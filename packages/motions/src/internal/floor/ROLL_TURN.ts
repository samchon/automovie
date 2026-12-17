import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Seconds a floor roll takes to turn the body once over its back. */
export const ROLL_TURN: IAutoMovieMotionHumanVariation.IRange = {
  key: "roll.turn",
  novice: 1.1,
  elite: 1.1,
  unit: "s",
  source: {
    type: "provisional",
    missing: "turn timing in forward and backward floor rolls",
  },
  axis: "timing",
  scatter: [0.12, 0.05],
};
