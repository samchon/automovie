import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Seconds per character between the slowest and fastest participants of the
 * everyday typing sample, at five characters per word.
 */
export const INTERVAL: IAutoMovieMotionHumanVariation.IRange = {
  key: "typeText.interval",
  novice: 60 / (34 * 5),
  elite: 60 / (79 * 5),
  unit: "s",
  axis: "speed",
  source: {
    type: "cited",
    citation:
      "Feit, Weir and Oulasvirta 2016, CHI '16, How We Type: Movement Strategies and Performance in Everyday Typing, Figure 3 caption: participants' sentence performance ranged from 34 to 79 wpm; at five characters per word, 60 / (wpm * 5) s per character",
  },
};
