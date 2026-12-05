import type { AutoMovieMotionHumanTimingPause } from "@automovie/interface";

/**
 * The seconds of each pause (provisional): `none` is no time, `brief` 0.15
 * (an interrupt's smooth blend), `beat` 0.4 (one swing of the `wave` gesture
 * and the flinch's return), `long` 0.8 (the hold of a posture gesture such as
 * `slump`).
 */
export const HUMAN_TIMING_PAUSES: Readonly<
  Record<AutoMovieMotionHumanTimingPause, number>
> = {
  none: 0,
  brief: 0.15,
  beat: 0.4,
  long: 0.8,
};
