import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How far the rear foot steps back along the force's line, leg lengths,
 * scattered from take to take and from performer to performer, less for a
 * practised performer (Bril et al. 2010 find trial-to-trial variability falls
 * with skill).
 */
export const STAGGER: IAutoMovieMotionHumanVariation.IRange = {
  key: "brace.stagger",
  novice: 0.3,
  elite: 0.3,
  unit: "",
  axis: "balance",
  scatter: [0.15, 0.06],
  source: {
    type: "provisional",
    missing:
      "the rear foot's step length of a stance set against an expected push, by skill",
  },
};
