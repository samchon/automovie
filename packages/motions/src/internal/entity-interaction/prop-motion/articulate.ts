import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreKinematics,
  AutoMovieCoreMotionCycle,
  AutoMovieCoreMotionProfile,
} from "@automovie/core";
import type {
  IAutoMovieArticulatedRigReader,
  IAutoMovieConstraintError,
  IAutoMovieJoint,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProp,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { holdEntityPlan } from "../../nonhuman-transport/holdEntityPlan";
import type { IPropMotionFinding } from "./IPropMotionFinding";
import { GRID } from "./articulate-operations/GRID";
import type { IMoved } from "./articulate-operations/IMoved";
import type { IPlanned } from "./articulate-operations/IPlanned";
import { JOIN } from "./articulate-operations/JOIN";
import { launch } from "./articulate-operations/launch";
import { settled } from "./articulate-operations/settled";
import { describePropMotionFinding } from "./describePropMotionFinding";
import { refusePropMotion } from "./refusePropMotion";

/**
 * Plan an entity's own joint movements.
 *
 * Reports profile and joint findings alongside the admitted pose interval.
 */
export function articulate<Link extends string>(
  props: IAutoMovieMotionProp.IArticulateProps<Link>,
): IAutoMovieMotionProp.IArticulateResult<Link> {
  function refuseTrack(
    finding: IPropMotionFinding,
    filmTime: number = props.tracks[0]?.profile.start ?? 0,
  ): IAutoMovieResult.IFailure<IAutoMovieMotionEntityPlan<Link>, IAutoMovieMotionProp.IError<"track">> {
    return refusePropMotion(
      props.entity.id,
      "articulate",
      holdEntityPlan(props.entity, props.placement, filmTime),
      "track",
      finding,
      { filmTime, point: props.placement.position },
    );
  }
  function kernelFailure<Cause extends "track" | "pose">(
    cause: Cause,
    prefix: string,
    sources: readonly IAutoMovieConstraintError[],
    filmTime: number,
    value: IAutoMovieMotionEntityPlan<Link>,
  ): IAutoMovieResult.IFailure<IAutoMovieMotionEntityPlan<Link>, IAutoMovieMotionProp.IError<Cause>> {
    return {
      success: false,
      value,
      errors: sources.map(
        (
          source: IAutoMovieConstraintError,
        ): IAutoMovieMotionProp.IError<Cause> => {
          const field: string = source.path.replace(/^\$input\.?/, "");
          const axis: string = cause === "pose" || field === ""
            ? prefix
            : `${prefix}.${field}`;
          return describePropMotionFinding(
            props.entity.id,
            "articulate",
            cause,
            {
              ...source,
              axis,
              path: `$input.${axis}`,
              feasible: source.feasible ?? null,
              source,
            },
            { filmTime, point: props.placement.position },
          );
        },
      ),
    };
  }
  if (props.tracks.length === 0)
    return refuseTrack({
      axis: "tracks",
      value: 0,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "" },
      reason: "no joint is moved",
      fix: "give at least one track",
    });
  // Each moved link's tracks, in the order the links first appear.
  const moved: IMoved<Link>[] = [];
  const indices: Map<Link, number> = new Map();
  const joints: Map<Link, IAutoMovieJoint> = new Map();
  let bounded: boolean = true;
  for (const { bone, joint } of props.entity.rig.bones) {
    joints.set(bone, joint);
    if (joint.type !== "fixed" && joint.type !== "spherical" &&
        (joint.coupling !== undefined ||
          joint.interlock !== undefined)) bounded =
          false;
  }
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  const cycles: IAutoMovieMotionCycle[] = [];
  for (const [i, track] of props.tracks.entries()) {
    const joint: IAutoMovieJoint | undefined = joints.get(track.link);
    const type: string | undefined = joint?.type;
    if (
      type === undefined ||
      (type !== "revolute" && type !== "continuous" && type !== "prismatic")
    )
      return refuseTrack({
        axis: `tracks[${i}].link`,
        value: track.link,
        feasible: null,
        reason:
          type === undefined
            ? `the rig has no link ${track.link}`
            : `the link ${track.link} is a ${type} joint, not one degree of freedom`,
        fix: "name a revolute, continuous or prismatic link of the rig",
      }, track.profile.start);
    // A pendulum's one prepared plan carries its period.
    const pendulum: IAutoMovieResult<AutoMovieCoreMotionProfile.IPendulumPlan, ErrorOfProfile, null> | undefined =
      track.profile.type === "pendulum"
        ? AutoMovieCoreMotionProfile.prepare(track.profile)
        : undefined;
    const prepared: ReturnType<typeof AutoMovieCoreMotionProfile.prepare> =
      pendulum ?? AutoMovieCoreMotionProfile.prepare(track.profile);
    if (!prepared.success) return kernelFailure("track", `tracks[${i}].profile`, prepared.errors, track.profile.start,
      holdEntityPlan(props.entity, props.placement, track.profile.start));
    const plan: IAutoMovieMotionProfile.IPlan = prepared.value;
    const period: number | undefined = pendulum?.success === true
      ? pendulum.value.period
      : undefined;
    // Every admitted rest-to-rest, braked or critically damped profile
    // stays between its two stated values. A pendulum can cross its rest.
    if (joint?.type === "revolute" || joint?.type === "prismatic") {
      const profile: IAutoMovieMotionProfile = track.profile;
      if (profile.type === "pendulum" ||
          Math.min(profile.from, profile.to) < joint.limit.min ||
          Math.max(profile.from, profile.to) > joint.limit.max) bounded = false;
    }
    const slot: number | undefined = indices.get(track.link);
    const known: IMoved<Link> | undefined = slot === undefined
      ? undefined
      : moved[slot];
    const tracks: IMoved<Link> = known ?? { link: track.link, list: [] };
    const list: IPlanned[] = tracks.list;
    const previous: IPlanned | undefined = list.at(-1);
    if (previous !== undefined) {
      const last: number = previous.plan.at(previous.plan.end).value;
      if (plan.start < previous.plan.end)
        return refuseTrack({
          axis: `tracks[${i}].profile.start`,
          value: plan.start,
          feasible: {
            kind: "range",
            minimum: previous.plan.end,
            maximum: null,
            unit: "s",
          },
          reason: `the track begins before ${track.link}'s track before it ends`,
          fix: "begin each track of a link after the one before it ends",
        }, plan.start);
      const first: number = plan.at(plan.start).value;
      if (Math.abs(first - last) > JOIN * Math.max(1, Math.abs(last)))
        return refuseTrack({
          axis: `tracks[${i}].profile`,
          value: first,
          feasible: { kind: "range", minimum: last, maximum: last, unit: "" },
          reason: `the track begins at ${first}, not where ${track.link}'s track before it ends, ${last}`,
          fix: "begin each track at the value the one before it ends at",
        }, plan.start);
    }
    list.push({
      start: plan.start,
      plan,
      profile: track.profile,
      period,
    });
    if (known === undefined) {
      indices.set(track.link, moved.length);
      moved.push(tracks);
    }
    if (period !== undefined) {
      const cycle: ReturnType<typeof AutoMovieCoreMotionCycle.prepareFromTime> =
        AutoMovieCoreMotionCycle.prepareFromTime({
          name: `swing:${track.link}`,
          start: plan.start,
          frequency: 1 / period,
        });
      if (!cycle.success) return kernelFailure("track", `tracks[${i}].profile`, cycle.errors, plan.start,
        holdEntityPlan(props.entity, props.placement, plan.start));
      cycles.push(cycle.value);
    }
    if (track.launch !== undefined) {
      const t: number = launch(track.profile, plan, period, track.launch);
      if (t !== Infinity)
        instants.push({ name: `launch:${track.link}`, time: t });
    }
  }
  // The track each moved link is on, found by the track starts once its list
  // is whole.
  const values: ((t: number) => number)[] = moved.map(
    ({ list }: IMoved<Link>): ((t: number) => number) => {
      const first: IPlanned = list[0]!;
      if (list.length === 1)
        return (t: number): number => first.plan.at(t).value;
      const after: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
        list.length,
        (index: number): number => list[index]!.start,
      );
      return (t: number): number => (list[after(t) - 1] ?? first).plan.at(t).value;
    },
  );
  function travelsAt(t: number): Partial<Record<Link, number>> {
    const travels: Partial<Record<Link, number>> = {};
    for (let i: number = 0; i < moved.length; ++i)
      travels[moved[i]!.link] = values[i]!(t);
    return travels;
  }

  // The rig resolves every scalar constraint even when no world frame is
  // requested. Its parent-first order can differ from the author's order.
  const rig: IAutoMovieArticulatedRigReader<Link> =
    AutoMovieCoreKinematics.prepareArticulatedRig(props.entity.rig);
  // Where each rig bone's value stands among the moved links, or none.
  const slots: number[] = rig.bones.map(
    (bone: Link): number => indices.get(bone) ?? -1,
  );
  const constraints: IAutoMovieArticulatedRigReader.IDemand = rig.demand([]);
  // The places of the moved links' values, in the rig's order.
  const order: number[] = slots.flatMap((slot: number, at: number): number[] =>
    slot < 0 ? [] : [at],
  );
  // The track ends once each, in time order.
  let startTime: number = Infinity;
  let endTime: number = -Infinity;
  for (const { list } of moved) {
    startTime = Math.min(startTime, list[0]!.plan.start);
    endTime = Math.max(endTime, list.at(-1)!.plan.end);
  }
  // The opening checks unmoved joints too. If any track lacks an interval
  // proof, keep the entire diagnostic grid and its exact accepted prefix.
  const ends: number[] = bounded ? [startTime] : moved
    .flatMap(({ list }: IMoved<Link>): number[] =>
      list.flatMap((entry: IPlanned): number[] => [
        entry.plan.start,
        settled(entry),
      ]),
    )
    .sort((a: number, b: number): number => a - b);
  const breaks: number[] = ends.filter(
    (value: number, at: number): boolean => at === 0 || value !== ends[at - 1],
  );
  let acceptedUntil: number | undefined;
  for (let k: number = 0; k < breaks.length; ++k) {
    const start: number = breaks[k]!;
    const span: { start: number; end: number } = {
      start,
      end: breaks[k + 1] ?? start,
    };
    const pieces: number = span.end > span.start ? GRID : 1;
    for (let step: number = 0; step < pieces; ++step) {
      const t: number =
        span.start + ((span.end - span.start) * step) / pieces;
      const resolved: IAutoMovieArticulatedRigReader.IScalarResult = constraints.read(
        undefined,
        undefined,
        slots.map((slot: number): number | undefined =>
          slot < 0 ? undefined : values[slot]!(t),
        ),
        order,
      );
      if (!resolved.success) {
        const value: IAutoMovieMotionEntityPlan<Link> = acceptedUntil === undefined
          ? holdEntityPlan(props.entity, props.placement, startTime)
          : entityPlan(acceptedUntil, true);
        return kernelFailure("pose", "tracks", resolved.errors, t, value);
      }
      acceptedUntil = t;
    }
  }
  return { success: true, value: entityPlan(endTime, false) };

  function entityPlan(
    end: number,
    partial: boolean,
  ): IAutoMovieMotionEntityPlan<Link> {
    return {
      entity: props.entity,
      start: startTime,
      end,
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root: {
          position: { ...props.placement.position },
          rotation: { ...props.placement.rotation },
        },
        links: {},
        travels: travelsAt(partial ? Math.min(t, end) : t),
      }),
      root: (): IAutoMovieRigidTransform => ({
        position: { ...props.placement.position },
        rotation: { ...props.placement.rotation },
      }),
      rate: (): null => null,
      cycles: partial ? [] : cycles,
      instants: (partial ? instants.filter((instant) => instant.time <= end) : instants).sort(
        (
          a: IAutoMovieMotionEntityPlan.IInstant,
          b: IAutoMovieMotionEntityPlan.IInstant,
        ): number => a.time - b.time,
      ),
    };
  }
}

type ErrorOfProfile = Extract<ReturnType<typeof AutoMovieCoreMotionProfile.prepare>, { success: false }>["errors"][number];
