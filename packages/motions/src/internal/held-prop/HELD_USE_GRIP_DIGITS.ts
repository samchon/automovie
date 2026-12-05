import type { IAutoMovieMotionHumanGrip } from "@automovie/interface";

/**
 * The digits whose phalanges and tips a held tool's hand keeps out of the
 * body.
 */
export const HELD_USE_GRIP_DIGITS: readonly IAutoMovieMotionHumanGrip.Digit[] = [
  "Thumb",
  "Index",
  "Middle",
  "Ring",
  "Little",
];
