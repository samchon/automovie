import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Rise to standing after the absorption, seconds, read at the jumper's
 * timing skill: a novice's 0.55 s and an elite's 0.4 s, a novice's take
 * straying 12 % and an elite's 5 % (provisional).
 */
export const JUMP_RISE: IAutoMovieMotionHumanVariation.IRange = {
  key: "jump.rise",
  novice: 0.55,
  elite: 0.4,
  unit: "s",
  axis: "timing",
  scatter: [0.12, 0.05],
  source: {
    type: "provisional",
    missing:
      "seconds from the landing's deepest absorption to standing for novice and trained jumpers, and their take-to-take spread",
  },
};
