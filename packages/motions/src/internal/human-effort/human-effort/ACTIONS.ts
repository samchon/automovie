import type { IAutoMovieMotionHumanEffort } from "@automovie/interface";

/**
 * Named moods as Effort settings: Laban's eight basic Effort actions use
 * Weight, Time and Space; a mood adds Flow.
 */
export const ACTIONS: Readonly<
  Record<
    IAutoMovieMotionHumanEffort.Action,
    IAutoMovieMotionHumanEffort.IEffort
  >
> = {
  punch: { weight: 1, time: 1, space: 1 },
  dab: { weight: -1, time: 1, space: 1 },
  press: { weight: 1, time: -1, space: 1 },
  glide: { weight: -1, time: -1, space: 1 },
  slash: { weight: 1, time: 1, space: -1 },
  flick: { weight: -1, time: 1, space: -1 },
  wring: { weight: 1, time: -1, space: -1 },
  float: { weight: -1, time: -1, space: -1 },
};
