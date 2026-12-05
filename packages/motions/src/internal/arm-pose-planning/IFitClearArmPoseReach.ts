import type { IAutoMoviePose } from "@automovie/interface";

/**
 * The reach an action comes to the hold by.
 */
export interface IFitClearArmPoseReach {
  /**
   * The pose the arms reach from.
   */
  entry: IAutoMoviePose;

  /**
   * The reach's time, seconds; positive.
   */
  seconds: number;

  /**
   * The return's time from the hold to the pose reached from, seconds;
   * positive.
   */
  back: number;
}
