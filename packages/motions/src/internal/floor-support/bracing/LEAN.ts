import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The trunk's inclination into a force from straight ahead, degrees,
 * scattered from take to take and from performer to performer, less for a
 * practised performer (Bril et al. 2010).
 */
export const LEAN: IAutoMovieMotionHumanVariation.IRange = {
  key: "brace.lean",
  novice: 10,
  elite: 10,
  unit: "degrees",
  axis: "balance",
  scatter: [0.25, 0.1],
  source: {
    type: "provisional",
    missing:
      "the trunk's lean into an expected push at the set of a braced stance, by skill",
  },
};
