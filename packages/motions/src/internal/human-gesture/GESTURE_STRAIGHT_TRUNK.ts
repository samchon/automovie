import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The trunk's joints of a body standing straight.
 */
export const GESTURE_STRAIGHT_TRUNK = {
  hips: [0, 0, 0],
  spine: [0, 0, 0],
  chest: [0, 0, 0],
} as const satisfies IAutoMovieMotionHumanPosture["joints"];
