import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * The surfaces of DigitSurface, as data.
 */
export const DIGIT_SURFACES = [
  "thumbTip",
  "thumbPad",
  "indexTip",
  "indexPad",
  "middleTip",
  "middlePad",
  "ringTip",
  "ringPad",
  "littleTip",
  "littlePad",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanHand.DigitSurface>[];
