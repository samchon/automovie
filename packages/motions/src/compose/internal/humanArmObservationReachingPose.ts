import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { humanTimingAimed } from "./humanTimingAimed";
import { humanArmObservationArcs } from "./humanArmObservationArcs";

/*
 * Measure the original blended-arm reach duration on an actual solved base. A
 * planner that already resolved its only planned arm's removed-goal base may
 * use that same complete pose instead of resolving it again.
 * Parameter body: The unchanged body whose rig admits every probe sample.
 * Parameter base: The actual canonical base pose; the measured arm's three joints
 * are replaced by each blend sample, while its fingers and ancestors remain
 * this base's.
 * Parameter side: The measured arm.
 * Parameter from: The original starting arm rotations.
 * Parameter to: The original ending arm rotations.
 * Parameter source: Optional exact FK source borrowed only until this measurement
 * returns or throws.
 * Parameter maximumSpeed: Optional elbow and wrist travel limit in metres per
 * second over minimum-jerk progress.
 * Returns: The transport time in seconds.
 */
export function humanArmObservationReachingPose(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMoviePose,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
  maximumSpeed?: number,
): number {
  // The wrist's travel timed as a reach-to-grasp to a point (McIntosh,
  // Mon-Williams and Tresilian 2018, `humanTimingAimed`);
  // the longest arc is the planner's to pace by (`longest`).
  const rate = maximumSpeed === undefined ? undefined : { peak: 0 };
  const wrist: number = humanArmObservationArcs(body, base, side, from, to, source, rate)[1]!;
  const aimed: number = humanTimingAimed(wrist, 0);
  return maximumSpeed === undefined
    ? aimed
    : Math.max(aimed, rate!.peak / maximumSpeed);
}
