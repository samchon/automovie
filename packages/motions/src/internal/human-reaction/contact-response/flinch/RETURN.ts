import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Seconds of the return from the peak.
 */
export const RETURN: IAutoMovieMotionHumanVariation.IRange = {
  key: "flinch.return",
  novice: 0.4,
  elite: 0.4,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: {
    type: "provisional",
    missing: "a measured recovery time of the startle's posture",
  },
};
