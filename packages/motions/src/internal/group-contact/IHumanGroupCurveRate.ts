import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * A curve's keys and the bound of its rate inside one cell.
 */
export interface IHumanGroupCurveRate {
  /** The curve's key seconds. */
  keys: readonly number[];

  /**
   * The bound of the rate over a window within one cell, or none where the
   * cell's rate is not bounded.
   */
  rate: (window: IAutoMovieMotionInterval) => number | undefined;
}
