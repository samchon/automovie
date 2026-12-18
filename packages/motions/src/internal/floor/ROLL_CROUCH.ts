import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Seconds to crouch into a floor roll's tuck, and to rise from it. */
export const ROLL_CROUCH: IAutoMovieMotionHumanVariation.IRange = {
  key: "roll.crouch",
  novice: 0.7,
  elite: 0.7,
  unit: "s",
  source: {
    type: "provisional",
    missing: "crouch and rise timing in floor rolls",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};
