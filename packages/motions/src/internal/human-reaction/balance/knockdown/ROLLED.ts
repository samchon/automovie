import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Seconds from the seat's landing to lying on the back. */
export const ROLLED: IAutoMovieMotionHumanVariation.IRange = {
  key: "knockdown.roll",
  novice: 0.65,
  elite: 0.65,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: {
    type: "provisional",
    missing: "a measured time from a seated landing to lying",
  },
};
