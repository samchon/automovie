import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionProfile,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRigReader,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProp,
} from "@automovie/interface";
import { prepareMonotoneInverse } from "../../nonhuman-transport/prepareMonotoneInverse";

/* One planned track and the profile it plans. */
interface IPlanned {
  start: number;
  plan: IAutoMovieMotionProfile.IPlan;
  profile: IAutoMovieMotionProfile;

  /* A pendulum's period, seconds. */
  period: number | undefined;
}

/* Poses read between consecutive track ends. */
const GRID: number = 32;

/*
 * The second a profile's value has settled for the rig's check: its end, or
 * for a closer that never settles the second `e^-64` of its way is left, and
 * for a pendulum one whole period, after which it repeats.
 */
function settled(entry: IPlanned): number {
  const { profile, plan }: IPlanned = entry;
  if (profile.type === "pendulum") return plan.start + entry.period!;
  if (profile.type === "damped")
    return plan.start + 64 / (2 * Math.PI * profile.frequency);
  return plan.end;
}

/*
 * The relative tolerance of a join between a link's tracks: the profiles land
 * on their end values to rounding, so a join is exact to a few ulps.
 */
const JOIN: number = 1e-9;

/*
 * The first second a profile reaches a value, inside the window where it moves
 * one way: its whole move, or a pendulum's first half swing.
 */
function launch(
  profile: IAutoMovieMotionProfile,
  plan: IAutoMovieMotionProfile.IPlan,
  period: number | undefined,
  value: number,
): number {
  const end: number =
    profile.type === "pendulum"
      ? plan.start + period! / 2
      : profile.type === "damped"
        ? // e^-64 of the way left: the closer has reached the value or never will.
          plan.start + 64 / (2 * Math.PI * profile.frequency)
        : plan.end;
  const first: number = plan.at(plan.start).value;
  const last: number = plan.at(end).value;
  // Measured along the direction the value moves, the profile never falls.
  const sign: number = last >= first ? 1 : -1;
  return prepareMonotoneInverse(
    (t: number): number => sign * plan.at(t).value,
    plan.start,
    end,
  )(sign * value);
}

/*
 * A moved link and its tracks in time order.
 */
interface IMoved<Link extends string> {
  link: Link;
  list: IPlanned[];
}

/**
 * Plan an entity's own joint movements.
 *
 * A link's value is its latest-begun track's profile at the second, with ties
 * going to the last authored track. It holds the first track's first value
 * before any track begins. A link with no track is absent from the pose. Each
 * pendulum track publishes a `swing:<link>` cycle at its exact period. A
 * track's `launch` value is published as `launch:<link>` at the first second
 * the profile reaches it: within its move, or within its first half swing for
 * a pendulum. The plan runs from the earliest track's start to the latest's
 * end, infinite when a closer or pendulum never settles.
 *
 * @param props The entity, its placement and its tracks. Before planning, the
 *   rig admits every pose the tracks reach: no joint past its limit, no
 *   interlocked joint off its rest while the joint that holds it lies outside
 *   its free range (a door hinged open while its bolt is out), no coupled
 *   joint driven but through a reversible coupling. A door is opened by first
 *   turning its key and then swinging its leaf, each on its own track.
 * @returns The plan, or a refusal: no track, a link the rig lacks or that is
 *   not a revolute, continuous or prismatic joint, a track that begins before
 *   the track of its link before it ends, one that does not begin at the
 *   value that track ends at, or a pose the rig refuses, at its second.
 * @throws {Error} As `AutoMovieEngineMotionProfile.prepare` refuses a
 *   profile's own figures.
 */
export function articulate<Link extends string>(
  props: IAutoMovieMotionProp.IArticulateProps<Link>,
): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
  if (props.tracks.length === 0)
    return {
      success: false,
      axis: "tracks",
      value: 0,
      feasible: { type: "range", minimum: 1, maximum: null, unit: "" },
      reason: "no joint is moved",
      fix: "give at least one track",
    };
  // Each moved link's tracks, in the order the links first appear.
  const moved: IMoved<Link>[] = [];
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  const cycles: IAutoMovieMotionCycle[] = [];
  for (const [i, track] of props.tracks.entries()) {
    const type: string | undefined = props.entity.rig.bones.find(
      (bone: (typeof props.entity.rig.bones)[number]): boolean =>
        bone.bone === track.link,
    )?.joint.type;
    if (
      type === undefined ||
      (type !== "revolute" && type !== "continuous" && type !== "prismatic")
    )
      return {
        success: false,
        axis: `tracks[${i}].link`,
        value: track.link,
        feasible: null,
        reason:
          type === undefined
            ? `the rig has no link ${track.link}`
            : `the link ${track.link} is a ${type} joint, not one degree of freedom`,
        fix: "name a revolute, continuous or prismatic link of the rig",
      };
    // A pendulum's one prepared plan carries its period.
    const pendulum: AutoMovieEngineMotionProfile.IPendulumPlan | undefined =
      track.profile.type === "pendulum"
        ? AutoMovieEngineMotionProfile.prepare(track.profile)
        : undefined;
    const plan: IAutoMovieMotionProfile.IPlan =
      pendulum ?? AutoMovieEngineMotionProfile.prepare(track.profile);
    const known: IMoved<Link> | undefined = moved.find(
      ({ link }: IMoved<Link>): boolean => link === track.link,
    );
    const tracks: IMoved<Link> = known ?? { link: track.link, list: [] };
    const list: IPlanned[] = tracks.list;
    const previous: IPlanned | undefined = list.at(-1);
    if (previous !== undefined) {
      const last: number = previous.plan.at(previous.plan.end).value;
      if (plan.start < previous.plan.end)
        return {
          success: false,
          axis: `tracks[${i}].profile.start`,
          value: plan.start,
          feasible: {
            type: "range",
            minimum: previous.plan.end,
            maximum: null,
            unit: "s",
          },
          reason: `the track begins before ${track.link}'s track before it ends`,
          fix: "begin each track of a link after the one before it ends",
        };
      const first: number = plan.at(plan.start).value;
      if (Math.abs(first - last) > JOIN * Math.max(1, Math.abs(last)))
        return {
          success: false,
          axis: `tracks[${i}].profile`,
          value: first,
          feasible: { type: "range", minimum: last, maximum: last, unit: "" },
          reason: `the track begins at ${first}, not where ${track.link}'s track before it ends, ${last}`,
          fix: "begin each track at the value the one before it ends at",
        };
    }
    list.push({
      start: plan.start,
      plan,
      profile: track.profile,
      period: pendulum?.period,
    });
    if (known === undefined) moved.push(tracks);
    if (pendulum !== undefined)
      cycles.push(
        AutoMovieEngineMotionCycle.prepareFromTime({
          name: `swing:${track.link}`,
          start: plan.start,
          frequency: 1 / pendulum.period,
        }),
      );
    if (track.launch !== undefined) {
      const t: number = launch(
        track.profile,
        plan,
        pendulum?.period,
        track.launch,
      );
      if (t !== Infinity)
        instants.push({ name: `launch:${track.link}`, time: t });
    }
  }
  const plans: IAutoMovieMotionProfile.IPlan[] = moved.flatMap(
    ({ list }: IMoved<Link>): IAutoMovieMotionProfile.IPlan[] =>
      list.map(
        (entry: IPlanned): IAutoMovieMotionProfile.IPlan => entry.plan,
      ),
  );
  // The track each moved link is on, found by the track starts once its list
  // is whole.
  const onTrack: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  >[] = moved.map(({ list }: IMoved<Link>): ((t: number) => number) =>
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      list.length,
      (index: number): number => list[index]!.start,
    ),
  );
  // Each moved link's value at a second, in the order of `moved`.
  function valuesAt(t: number): number[] {
    return moved.map(({ list }: IMoved<Link>, k: number): number => {
      const chosen: IPlanned = (list[onTrack[k]!(t) - 1] ?? list[0])!;
      return chosen.plan.at(t).value;
    });
  }
  function travelsAt(t: number): Partial<Record<Link, number>> {
    const values: number[] = valuesAt(t);
    const travels: Partial<Record<Link, number>> = {};
    for (let i: number = 0; i < moved.length; ++i)
      travels[moved[i]!.link] = values[i]!;
    return travels;
  }

  // The rig admits every planned pose: no joint past its limit, no
  // interlocked joint off its rest while its holder is outside its free
  // range, no coupled joint driven but through a reversible coupling. Each
  // profile moves one way between its link's track ends, so the poses are
  // read at every track's ends and on an even grid between consecutive ones.
  const rig: IAutoMovieArticulatedRigReader<Link> =
    AutoMovieEngineKinematics.prepareArticulatedRig(props.entity.rig);
  // Where each rig bone's value stands among the moved links, or none.
  const slots: number[] = props.entity.rig.bones.map(
    (bone: (typeof props.entity.rig.bones)[number]): number =>
      moved.findIndex(({ link }: IMoved<Link>): boolean => link === bone.bone),
  );
  const whole: IAutoMovieArticulatedRigReader.IDemand = rig.demand();
  // The places of the moved links' values, in the rig's order.
  const order: number[] = slots.flatMap(
    (slot: number, at: number): number[] => slot < 0 ? [] : [at],
  );
  // The track ends once each, in time order.
  const ends: number[] = moved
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
      const values: number[] = valuesAt(t);
      try {
        whole.read(
          undefined,
          undefined,
          slots.map((slot: number): number | undefined =>
            slot < 0 ? undefined : values[slot],
          ),
          order,
        );
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return {
          success: false,
          axis: "tracks",
          value: t,
          feasible: null,
          reason: `the rig refuses the pose at ${t} s: ${error.message}`,
          fix: "keep each joint within its limit, unlock an interlocked joint before moving it, and drive a coupled joint through its leader",
        };
      }
    }
  }
  return {
    success: true,
    plan: {
      entity: props.entity,
      start: Math.min(
        ...plans.map((p: IAutoMovieMotionProfile.IPlan): number => p.start),
      ),
      end: Math.max(
        ...plans.map((p: IAutoMovieMotionProfile.IPlan): number => p.end),
      ),
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root: {
          position: { ...props.placement.position },
          rotation: { ...props.placement.rotation },
        },
        links: {},
        travels: travelsAt(t),
      }),
      rate: (): null => null,
      cycles,
      instants: instants.sort(
        (
          a: IAutoMovieMotionEntityPlan.IInstant,
          b: IAutoMovieMotionEntityPlan.IInstant,
        ): number => a.time - b.time,
      ),
    },
  };
}
