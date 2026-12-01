import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { humanArmObservationArcs } from "./humanArmObservationArcs";

/*
 * The longest of the elbow's, the wrist's and the middle fingertip's arcs on
 * the joint-space blend from one arm to another, read on an actual solved
 * base as `reachingPose` reads them.
 * Parameter body: The unchanged body whose rig admits every probe sample.
 * Parameter base: The actual canonical base pose.
 * Parameter side: The measured arm.
 * Parameter from: The starting arm rotations.
 * Parameter to: The ending arm rotations.
 * Parameter source: Optional exact FK source borrowed only until this measurement
 * returns or throws.
 * Returns: Metres.
 */
export function humanArmObservationLongest(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMoviePose,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
): number {
  return Math.max(...humanArmObservationArcs(body, base, side, from, to, source));
}
