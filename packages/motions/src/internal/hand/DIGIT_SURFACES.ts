import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IDigitSurface } from "./IDigitSurface";

export const DIGIT_SURFACES: Readonly<
  Record<IAutoMovieMotionHumanHand.DigitSurface, IDigitSurface>
> = {
  thumbTip: { name: "thumbTip", digit: "Thumb", surface: "tip" },
  thumbPad: { name: "thumbPad", digit: "Thumb", surface: "pad" },
  indexTip: { name: "indexTip", digit: "Index", surface: "tip" },
  indexPad: { name: "indexPad", digit: "Index", surface: "pad" },
  middleTip: { name: "middleTip", digit: "Middle", surface: "tip" },
  middlePad: { name: "middlePad", digit: "Middle", surface: "pad" },
  ringTip: { name: "ringTip", digit: "Ring", surface: "tip" },
  ringPad: { name: "ringPad", digit: "Ring", surface: "pad" },
  littleTip: { name: "littleTip", digit: "Little", surface: "tip" },
  littlePad: { name: "littlePad", digit: "Little", surface: "pad" },
};
