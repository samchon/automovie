import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Knee flexion of the set posture, degrees: a slightly bent ready stance,
 * scattered from take to take and from performer to performer, less for a
 * practised performer (Bril et al. 2010).
 */
export const KNEE: IAutoMovieMotionHumanVariation.IRange = {
  key: "brace.knee",
  novice: 25,
  elite: 25,
  unit: "degrees",
  axis: "balance",
  scatter: [0.2, 0.08],
  source: {
    type: "provisional",
    missing:
      "the knee flexion of a stance set against an expected push, by skill",
  },
};
