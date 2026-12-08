import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { findHumanPersonSlot } from "../../action-placement/findHumanPersonSlot";
import { prepareHumanPerformanceBones } from "../../human-performance-reading/prepareHumanPerformanceBones";
import { prepareHumanPerformanceWhen } from "../../human-performance-reading/prepareHumanPerformanceWhen";
import { REACTION as HUMAN_PERCEPTION_REACTION } from "../../law/human-perception/REACTION";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { HumanAimReader } from "../HumanAimReader";
import { prepareSelfAim } from "./prepareSelfAim";
import { readHumanRegionTangent } from "./readHumanRegionTangent";

/**
 * The aim at another performer's region, or at one's own.
 */
export function preparePersonAim(
  self: IHumanPerformanceState,
  target: Extract<IAutoMovieMotionTarget, { kind: "person" }>,
  aimer: IAutoMovieMotionHumanPerformanceAim.IOwn,
  meetings: readonly (number | undefined)[] | undefined,
): HumanAimReader {
  // The aiming performer's own body is its own, as a `self` target's.
  if (aimer.subject !== undefined && target.subject === aimer.subject)
    return prepareSelfAim(aimer, target.region, target.tangent);
  const index: number = findHumanPersonSlot(self, target.subject);
  // A person whose place at the perceived second is not decided yet is
  // refused, as every other reader of a performer refuses it, never
  // read in the pose they entered with; one of the aiming performer's
  // own parallel group is read no later than the aiming action's start
  // (`HumanPerformanceRead.prepareWhen`).
  const when: (t: number) => number = prepareHumanPerformanceWhen(
    self,
    target.subject,
    (): string => "target.subject",
    meetings?.[index],
  );
  const regions: IAutoMovieHumanoidSurfaces.ISurfaces["regions"] | undefined =
    self.people[index]?.performer.body.surfaces.regions;
  // The region's frame, or the surface point a tangent offset lays beside it.
  const body: IAutoMovieMotionHumanBody | undefined =
    self.people[index]?.performer.body;
  const region: IAutoMovieHumanoidSurfaces.IFrame | undefined =
    body === undefined
      ? undefined
      : readHumanRegionTangent(body, target.region, target.tangent);
  const bones: ReturnType<typeof prepareHumanPerformanceBones> =
    prepareHumanPerformanceBones(
      self,
      target.subject,
      region === undefined ? [] : [region.bone],
    );
  const place:
    | ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
      >
    | undefined =
    region === undefined
      ? undefined
      : AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          region,
        );
  return (t: number): IAutoMovieMotionHumanPerformanceAim.IResult => {
    const perceived: number = when(t - HUMAN_PERCEPTION_REACTION);
    if (region === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target.region",
        value: target.region,
        feasible: {
          kind: "alternatives",
          values: Object.keys(regions!),
        },
        reason: `${target.subject}'s body has no region named ${target.region}`,
        fix: "aim at one of the regions the body declares",
      });

    // A person is followed as a person follows one: where the performer
    // perceived them a reaction time earlier. Read at the same instant,
    // two performers aiming at each other would each read the posture
    // still being solved.
    const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place!(
      bones(perceived)[AutoMovieEngineBoneIndex[region.bone]]!,
    );
    return { point: placed.point, normal: placed.normal };
  };
}
