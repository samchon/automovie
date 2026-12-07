import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

/**
 * The gesture kinds whose hand goals read the posed trunk already.
 */
export const GESTURE_TRUNK_POSED_KINDS: readonly IAutoMovieMotionHumanGestureStroke.Kind[] = [
  "point",
  "touchFace",
  "pushGlasses",
  "scratchHead",
];
