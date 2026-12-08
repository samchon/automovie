import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The factor on a mechanism's pace (`HUMAN_OPERATE_PACE`) for one performer
 * and one operation: the same nominal pace at every skill, scattered from
 * take to take and from performer to performer, less for a practised
 * performer (Bril et al. 2010 find trial-to-trial variability falls with
 * skill).
 */
export const HUMAN_OPERATE_RATE: IAutoMovieMotionHumanVariation.IRange = {
  key: "operate.rate",
  novice: 1,
  elite: 1,
  unit: "",
  axis: "timing",
  scatter: [0.15, 0.05],
  source: {
    type: "provisional",
    missing:
      "the speed of pressing, turning and sliding household controls by practice",
  },
};
