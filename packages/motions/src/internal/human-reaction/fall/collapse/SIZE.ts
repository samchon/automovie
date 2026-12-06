import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How far this fall's sag, fold and brace go as a share of their stage
 * readings, scattered from one fall to the next.
 */
export const SIZE: IAutoMovieMotionHumanVariation.IRange = {
  key: "collapse.size",
  novice: 1,
  elite: 1,
  unit: "",
  scatter: [0.15, 0.08],
  source: {
    type: "provisional",
    missing: "the trial-to-trial scatter of a staged collapse's angles",
  },
};
