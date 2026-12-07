import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

/**
 * A walk's gait for the speed a leaf carries the stance at, and the most the
 * leaf may hurry it.
 */
export interface IHumanTravelLeafWalkPaced {
  /** The gait. */
  gait: IAutoMovieMotionHumanWalkGait;

  /**
   * The most the walk's clock may run ahead of its own, a multiple: the
   * cadence at the walk-to-run transition over the gait's own.
   */
  hurry: number;

  /**
   * The most a swing may be hurried past its own pace: to its normal share
   * of the step period at the walk-to-run transition.
   */
  swingHurry: number;

  /**
   * The most double support may be hurried past its own pace: to the rest of
   * that step period.
   */
  supportHurry: number;

  /** The gait's step period, seconds. */
  period: number;
}
