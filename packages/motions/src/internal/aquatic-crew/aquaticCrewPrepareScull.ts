import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRigReader,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionPose,
  IAutoMovieMotionSlot,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { Links } from "./Links";
import type { SiteRead } from "./SiteRead";
import type { StationRead } from "./StationRead";
import { admitReach } from "./admitReach";
import { instant } from "./instant";
import { prepareStation } from "./prepareStation";
import { stationIdentity } from "./stationIdentity";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";

/**
 * Bind both stations to one complete stroke of a placed vehicle plan.
 */
export function aquaticCrewPrepareScull<Link extends string>(
  props: IAutoMovieMotionHumanAquaticCrew.IProps<Link>,
): IAutoMovieResult<
  IAutoMovieMotionHumanAquaticCrew.IPrepared,
  IAutoMovieMotionError | AutoMovieEngineMotionSampling.IPlaybackTimeError,
  null
> {
  const { hull, crew, stroke, placement, waterline } = props;
  const catchAt: number | undefined =
    stroke === 0 ? hull.start : instant(hull, `catch${stroke}`);
  const extraction: number | undefined = instant(hull, `extract${stroke}`);
  const nextCatch: number | undefined = instant(hull, `catch${stroke + 1}`);
  if (
    catchAt === undefined ||
    extraction === undefined ||
    nextCatch === undefined ||
    catchAt >= extraction ||
    extraction >= nextCatch
  )
    return refused({
      kind: "parameter",
      axis: "stroke",
      value: stroke,
      reason: "the hull publishes no complete stroke with an extraction",
      fix: "select a stroke contained in one constant-speed phase",
    });

  const bowId: IAutoMovieMotionHumanAquaticCrew.IStationIdentity =
    stationIdentity(crew.bow);
  const strokeId: IAutoMovieMotionHumanAquaticCrew.IStationIdentity =
    stationIdentity(crew.stroke);
  if (bowId.performer === strokeId.performer)
    return refused({
      kind: "participant",
      axis: "crew.stroke",
      value: strokeId.performer,
      reason: "the same performer occupies both stations",
      fix: "name a different performer for the stroke station",
    });

  const { offset, scale } = placement;
  const from: number = offset + scale * catchAt;
  const release: number = offset + scale * extraction;
  const to: number = offset + scale * nextCatch;
  const clock: ReturnType<
    typeof AutoMovieEngineMotionSampling.preparePlaybackTime
  > = AutoMovieEngineMotionSampling.preparePlaybackTime({
    source: { start: catchAt, end: nextCatch },
    placement: { offset, scale },
    parent: { start: from, end: to },
    loop: "none",
  });
  if (!clock.success) return clock;
  if (from >= release || release >= to)
    return refused({
      kind: "parameter",
      axis: "placement",
      value: { offset, scale },
      reason: "the placed catch and extraction seconds are no longer ordered",
      fix: "place the stroke at a positive scale with distinct film seconds",
    });
  const second: ReturnType<typeof clock.value> = clock.value("after");

  const rig: IAutoMovieArticulatedRigReader<Link> =
    AutoMovieEngineKinematics.prepareArticulatedRig(hull.entity.rig);
  const links: Link[] = [];
  const used: Set<string> = new Set();
  const missing: IAutoMovieMotionError[] = [];
  function bind(
    id: string,
    kind: IAutoMovieAffordance["kind"],
    role?: IAutoMovieMotionSlot.Role,
  ): SiteRead | null {
    const site: IAutoMovieSite<Link> | undefined = hull.entity.sites.find(
      (site: IAutoMovieSite<Link>): boolean => site.id === id,
    );
    const at: number = site === undefined ? -1 : rig.bones.indexOf(site.link);
    if (
      used.has(id) ||
      site?.affordance.kind !== kind ||
      at < 0 ||
      (role !== undefined &&
        !hull.entity.slots.some(
          (slot: IAutoMovieMotionSlot.ISlot): boolean =>
            slot.site === id && slot.roles.includes(role),
        ))
    ) {
      missing.push(toHumanMotionError({
        kind: "affordance",
        axis: "hull.site",
        value: `${hull.entity.id}.${id}`,
        reason: `the station needs its own ${kind} site at ${id}`,
        fix: "name a distinct hull site that admits this contact",
      }, from));
      return null;
    }
    used.add(id);
    links.push(site.link);
    const local: IAutoMovieRigidTransform = {
      position: { ...site.affordance.frame.translation },
      rotation: { ...site.affordance.frame.rotation },
    };
    return {
      depth: site.affordance.depth ?? 0,
      frame: (links: Links): IAutoMovieRigidTransform => {
        const frame: IAutoMovieTransform = links[at]!;
        return AutoMovieEngineRigidTransform.prepareCompose({
          position: frame.translation,
          rotation: frame.rotation,
        })(local);
      },
    };
  }

  const bowCandidate = prepareStation(bowId, bind, waterline);
  const aftCandidate = prepareStation(strokeId, bind, waterline);
  if (bowCandidate === null || aftCandidate === null)
    return { success: false, value: null, errors: missing };
  const bow: StationRead = bowCandidate;
  const aft: StationRead = aftCandidate;
  const articulation: IAutoMovieArticulatedRigReader.IDemand = rig.demand(
    links,
  );
  const pose: IAutoMovieMotionEntityPlan<Link>["pose"] = hull.pose;
  const entered: IAutoMovieMotionPose<Link> = pose(catchAt);
  const travel: readonly Link[] = Object.keys(entered.travels) as Link[];
  const order: readonly number[] = travel.map((link: Link): number =>
    rig.bones.indexOf(link),
  );
  function place(
    state: IAutoMovieMotionPose<Link>,
  ): IAutoMovieMotionHumanAquaticCrew.IStations<IAutoMovieMotionHumanAquaticCrew.IStationFrame> {
    const values: (number | undefined)[] = [];
    for (let i: number = 0; i < order.length; ++i)
      values[order[i]!] = state.travels[travel[i]!];
    const world: Links = articulation.read(
      undefined,
      {
        translation: state.root.position,
        rotation: state.root.rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
      values,
      order,
    );
    return { bow: bow(world), stroke: aft(world) };
  }

  const first: ReturnType<typeof place> = place(entered);
  const finish: ReturnType<typeof place> = place(pose(extraction));
  const unreachable = [
    ...admitReach(crew.bow, first.bow, finish.bow, from, release),
    ...admitReach(crew.stroke, first.stroke, finish.stroke, from, release),
  ];
  if (unreachable.length !== 0)
    return { success: false, value: null, errors: unreachable };
  return {
    success: true,
    ...(clock.warnings === undefined ? {} : { warnings: clock.warnings }),
    value: {
      hull: hull.entity.id,
      crew: { bow: bowId, stroke: strokeId },
      catch: from,
      extraction: release,
      nextCatch: to,
      at: (seconds: number): ReturnType<typeof place> =>
        place(pose(seconds === release ? extraction : second(seconds).time)),
    },
  };
}

/** Keep stroke-level placement failures at the original authored field. */
function refused(
  issue: Parameters<typeof toHumanMotionError>[0],
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return { success: false, value: null, errors: [toHumanMotionError(issue)] };
}
