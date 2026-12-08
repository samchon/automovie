import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Five characters per word, at the limits of the measured everyday sample. */
export const INTERVAL: IAutoMovieMotionHumanVariation.IRange = {
  key: "typeText.interval",
  novice: 60 / (34 * 5),
  elite: 60 / (79 * 5),
  unit: "s",
  axis: "speed",
  source: {
    type: "cited",
    citation: "Feit, Weir and Oulasvirta 2016, How We Type, Figure 3",
  },
};
