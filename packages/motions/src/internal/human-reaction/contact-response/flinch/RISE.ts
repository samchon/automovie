import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Seconds from the stimulus to the startle's peak, a reflex skill does not
 * change (Brown et al. 1991, Brain 114:1891), with a trial-to-trial scatter
 * (provisional; missing: the startle peak's coefficient of variation).
 */
export const RISE: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.rise",
  novice: 0.2,
  elite: 0.2,
  unit: "s",
  axis: "timing",
  scatter: [0.1, 0.1],
  source: {
    type: "cited",
    citation:
      "Brown et al. 1991, Brain 114:1891: the startle's head and arm components peak within about 0.2 s",
  },
};
