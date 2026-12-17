import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Seconds from the blow to the seat's landing. */
export const SEATED: IAutoMovieMotionHumanVariation.IRange = {
  key: "knockdown.seated",
  novice: 0.45,
  elite: 0.45,
  unit: "s",
  axis: "timing",
  scatter: [0.1, 0.1],
  source: {
    type: "provisional",
    missing: "a measured knockdown seat-contact time",
  },
};
