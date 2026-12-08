import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How long the hand dwells on a mechanism before working it and after,
 * seconds: a brief pause (`HUMAN_TIMING_PAUSES.brief`) for a practised
 * performer, longer and more scattered for a novice who checks the part
 * before acting on it.
 */
export const HUMAN_OPERATE_DWELL: IAutoMovieMotionHumanVariation.IRange = {
  key: "operate.dwell",
  novice: 0.25,
  elite: 0.15,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.12],
  source: {
    type: "provisional",
    missing:
      "the dwell of a hand on a control before and after operating it, by practice",
  },
};
