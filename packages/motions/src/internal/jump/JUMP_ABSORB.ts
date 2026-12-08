import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Landing absorption duration, seconds: 0.3 at every skill, a novice's take
 * straying 12 % and an elite's 5 % (provisional).
 */
export const JUMP_ABSORB: IAutoMovieMotionHumanVariation.IRange = {
  key: "jump.absorb",
  novice: 0.3,
  elite: 0.3,
  unit: "s",
  axis: "timing",
  scatter: [0.12, 0.05],
  source: {
    type: "provisional",
    missing:
      "landing absorption seconds of novice and trained jumpers, and their take-to-take spread",
  },
};
