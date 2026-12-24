import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { bothArms } from "./bothArms";
import { rangeShare } from "./rangeShare";

/**
 * Straight arms raised forward to overhead, turned in as far as a raised shoulder asks,
 * with the elbows free to bend behind the head.
 */
export function overhead(elbow: Angle, spread: number = 0): Shape["joints"] {
  return bothArms(
    { flexion: 172, abduction: spread, twist: rangeShare(-0.7) },
    elbow,
  );
}
type Shape = IAutoMovieMotionHumanPose.IBodyShape;

type Angle = IAutoMovieMotionHumanPose.Angle;
