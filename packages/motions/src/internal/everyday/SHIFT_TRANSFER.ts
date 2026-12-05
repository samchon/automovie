import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * A weight shift's transfer seconds when none is given, varied by the
 * performer's draw.
 */
export const SHIFT_TRANSFER: IAutoMovieMotionHumanVariation.IRange = {
  key: "shiftStandingWeight.transfer",
  novice: 0.8,
  elite: 0.8,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: {
    type: "provisional",
    missing:
      "the duration of a deliberate lateral weight transfer in quiet standing, from force-plate studies",
  },
};
