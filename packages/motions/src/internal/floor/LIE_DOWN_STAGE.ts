import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Provisional descent timing for each stance transition. */
export const LIE_DOWN_STAGE: IAutoMovieMotionHumanVariation.IRange = {
  key: "lieDown.stage",
  novice: 1.2,
  elite: 1.2,
  unit: "s",
  source: {
    type: "provisional",
    missing:
      "the duration of each component of an adult's descent to the floor, and its spread across skill and trials",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};
