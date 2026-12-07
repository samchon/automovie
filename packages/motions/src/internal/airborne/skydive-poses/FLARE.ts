import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { pose as skydivePosesPose } from "./pose";

/**
 * The flare: both toggles down, feet and knees together, knees bent.
 */
export const FLARE: IAutoMovieMotionHumanLieDown.IPose = skydivePosesPose(
  0,
  0,
  {
    leg: [20, 0, 0],
    knee: 25,
    arm: [30, 30, 0],
    elbow: 20,
    neck: 0,
  },
);
