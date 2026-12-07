import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { pose as skydivePosesPose } from "./pose";

/**
 * The belly-to-earth arch.
 */
export const ARCH: IAutoMovieMotionHumanLieDown.IPose = skydivePosesPose(
  88,
  0,
  {
    leg: [-15, 25, 0],
    knee: 45,
    arm: [30, 80, 0],
    elbow: 80,
    neck: -35,
  },
);
