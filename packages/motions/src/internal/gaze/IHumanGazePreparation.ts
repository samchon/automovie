import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

import type { IHumanGazeShares } from "./IHumanGazeShares";
import type { IHumanGazeTiming } from "./IHumanGazeTiming";

/**
 * The gaze defaults a look reads: the split's shares, the timing and the cued
 * lag.
 */
export interface IHumanGazePreparation {
  shares: IHumanGazeShares;
  timing: IHumanGazeTiming;
  lag: number;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}
