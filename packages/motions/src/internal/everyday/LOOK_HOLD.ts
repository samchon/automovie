import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * How long a look holds after it settles when the author states no duration,
 * seconds: about two fixations of scene viewing, whose mean is near 0.3 s
 * (Henderson 2003, Trends Cogn Sci 7:498), scattered as fixation durations
 * are.
 */
export const LOOK_HOLD: IAutoMovieMotionHumanVariation.IRange = {
  key: "look.hold",
  novice: 0.6,
  elite: 0.6,
  unit: "s",
  axis: "timing",
  scatter: [0.3, 0.3],
  source: {
    type: "provisional",
    missing:
      "how long a bystander's orienting gaze dwells on what drew it, from eye tracking",
  },
};
