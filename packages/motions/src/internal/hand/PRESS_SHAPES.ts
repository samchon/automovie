import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/** The shapes a digit that does not press takes, in order of preference. */
export const PRESS_SHAPES: readonly IAutoMovieMotionHumanHand.Shape[] = [
  "relaxed",
  "flat",
  "fist",
];
