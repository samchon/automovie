import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * The surfaces of Surface, as data.
 */
export const SURFACES = [
  "palm",
  "grip",
  "fist",
  "handBack",
  "indexTip",
  "wrist",
  "thumbTip",
  "thumbPad",
  "indexPad",
  "middleTip",
  "middlePad",
  "ringTip",
  "ringPad",
  "littleTip",
  "littlePad",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanHand.Surface>[];
