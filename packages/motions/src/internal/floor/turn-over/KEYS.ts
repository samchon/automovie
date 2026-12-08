import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { LIE_DOWN_POSES } from "../../floor-support/recovery/LIE_DOWN_POSES";

/**
 * The limb postures at each quarter turn, from the back over the left side.
 */
export const KEYS: readonly IAutoMovieMotionHumanPosture["joints"][] = [
  LIE_DOWN_POSES.supine.joints,
  LIE_DOWN_POSES.lateralLeft.joints,
  LIE_DOWN_POSES.prone.joints,
  LIE_DOWN_POSES.lateralRight.joints,
];
