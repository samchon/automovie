import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

// Verrel et al. (2013, DOI 10.3389/fnhum.2013.00157) report differences in
// coordination at the same bow reversal, not the length of a free violin lift.
export const BOW_VIOLIN_LIFT: IAutoMovieMotionHumanVariation.IRange = {
  key: "bowViolin.lift",
  novice: 0.4,
  elite: 0.3,
  unit: "s",
  axis: "speed",
  source: {
    type: "provisional",
    missing:
      "the time to lift the bow clear after a stroke by violin proficiency",
  },
};
