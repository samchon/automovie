import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Seconds of each half turn, read at the performer's skill and scattered per
 * performer and occurrence (`AutoMovieMotionHumanVariation.quantity`).
 */
export const HALF: IAutoMovieMotionHumanVariation.IRange = {
  key: "logRoll.half",
  novice: 0.7,
  elite: 0.7,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the duration of a lying adult's half log roll, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};
