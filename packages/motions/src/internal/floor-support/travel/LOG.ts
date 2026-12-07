import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { LIE_DOWN_POSES } from "../recovery/LIE_DOWN_POSES";

/**
 * The straight log: legs extended, arms overhead along the long axis,
 * provisional angles, missing: the joint angles of a log roll's straight
 * body.
 */
export const LOG: IAutoMovieMotionHumanPosture["joints"] = {
  ...LIE_DOWN_POSES.supine.joints,
  leftUpperLeg: [0, 3, 0],
  rightUpperLeg: [0, 3, 0],
  leftLowerLeg: [3, 0, 0],
  rightLowerLeg: [3, 0, 0],
  leftUpperArm: [160, 5, 0],
  rightUpperArm: [160, 5, 0],
  leftLowerArm: [10, 0, 0],
  rightLowerArm: [10, 0, 0],
};
