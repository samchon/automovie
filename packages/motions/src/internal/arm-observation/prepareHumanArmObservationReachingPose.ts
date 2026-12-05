import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanArmObservationArcsRate } from "./IHumanArmObservationArcsRate";
import { prepareHumanArmObservationArcs } from "./prepareHumanArmObservationArcs";
import { prepareHumanTimingAimed } from "../authored-motion-timing/prepareHumanTimingAimed";

/**
 * Measure the original blended-arm reach duration on an actual solved base. A
 * planner that already resolved its only planned arm's removed-goal base may
 * use that same complete pose instead of resolving it again.
 * Parameter body: The unchanged body whose rig admits every probe sample.
 * Parameter side: The measured arm.
 * Parameter maximumSpeed: Optional elbow and wrist travel limit in metres per
 * second over minimum-jerk progress.
 * Returns: The reader of the transport time in seconds, at the actual canonical
 * base pose, whose measured arm's three joints are replaced by each blend
 * sample, while its fingers and ancestors remain this base's, and the original
 * starting and ending arm rotations.
 */
export function prepareHumanArmObservationReachingPose(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  maximumSpeed?: number,
): (
  base: IAutoMoviePose,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
) => number {
  const arcs: ReturnType<typeof prepareHumanArmObservationArcs> =
    prepareHumanArmObservationArcs(body, side, maximumSpeed !== undefined);
  const aim: ReturnType<typeof prepareHumanTimingAimed> =
    prepareHumanTimingAimed(0);
  return (
    base: IAutoMoviePose,
    from: IAutoMovieMotionHumanArmClearance.IArm,
    to: IAutoMovieMotionHumanArmClearance.IArm,
  ): number => {
    // The wrist's travel timed as a reach-to-grasp to a point (McIntosh,
    // Mon-Williams and Tresilian 2018, `prepareHumanTimingAimed`);
    // the longest arc is the planner's to pace by (`longest`).
    const { wrist, peak }: IHumanArmObservationArcsRate = arcs(base, from, to);
    const aimed: number = aim(wrist);
    return maximumSpeed === undefined
      ? aimed
      : Math.max(aimed, peak / maximumSpeed);
  };
}
