import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * Push-off duration, seconds, read at the jumper's timing skill: a novice's
 * slower 0.34 s and an elite's quicker 0.26 s take-off contact of a one-foot
 * jump from walking, a novice's take straying 12 % and an elite's 5 %
 * (provisional).
 */
export const JUMP_PUSH: IAutoMovieMotionHumanVariation.IRange = {
  key: "jump.push",
  novice: 0.34,
  elite: 0.26,
  unit: "s",
  axis: "timing",
  scatter: [0.12, 0.05],
  source: {
    type: "provisional",
    missing:
      "one-foot take-off contact seconds of novice and trained jumpers from walking, and their take-to-take spread",
  },
};
