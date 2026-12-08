import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { pose as skydivePosesPose } from "./pose";

/**
 * The arms spread out level at the deployment's snatch, on their way from the
 * arch up to the risers: the hands pass wide of the head.
 */
export const SPREAD: IAutoMovieMotionHumanLieDown.IPose = skydivePosesPose(
  45,
  0,
  {
    leg: [0, 15, 0],
    knee: 30,
    arm: [20, 90, 0],
    elbow: 10,
    neck: -15,
  },
);
