import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Seconds a defensive limb or head displacement takes from onset to set: 0.30 s
 * for a novice to 0.20 s for an elite on the `speed` axis (provisional, missing:
 * a measured onset-to-completion time of a block or a slip; a 10 to 20 cm guard
 * or head displacement on a minimum-jerk profile at guard hand speeds).
 */
export const DEFEND_MOVEMENT: IAutoMovieMotionHumanVariation.IRange = {
  key: "defend.movement",
  novice: 0.3,
  elite: 0.2,
  unit: "s",
  axis: "speed",
  scatter: [0.07, 0.025],
  source: {
    type: "provisional",
    missing: "a measured onset-to-completion time of a block or a slip",
  },
};
