import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { pose as skydivePosesPose } from "./pose";

/**
 * The hang under the canopy, the hands up on the toggles.
 */
export const HANG: IAutoMovieMotionHumanLieDown.IPose = skydivePosesPose(0, 0, {
  leg: [10, 5, 0],
  knee: 15,
  arm: [15, 150, 0],
  elbow: 20,
  neck: 0,
});
