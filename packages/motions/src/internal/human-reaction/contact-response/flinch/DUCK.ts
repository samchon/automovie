import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The neck's added flexion at full intensity, a share of its flexion range.
 */
export const DUCK: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.duck",
  novice: 0.25,
  elite: 0.25,
  unit: "",
  scatter: [0.2, 0.12],
  source: {
    type: "provisional",
    missing: "a measured startle neck flexion",
  },
};
