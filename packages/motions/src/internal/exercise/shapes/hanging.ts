import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { bothArms } from "./bothArms";

/**
 * Straight arms that hang plumb under a trunk tipped forward by `pitch` degrees, an equal
 * angle at the shoulder.
 */
export function hanging(pitch: number, spread: number = 5): Shape["joints"] {
  return bothArms({ flexion: pitch, abduction: spread }, 0);
}

type Shape = IAutoMovieMotionHumanPose.IBodyShape;
