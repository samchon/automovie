import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * A shift with its author bounds' names and admitted numeric terms.
 */
export interface IShift {
  /**
   * The part moved to keep the centre of mass over the support.
   */
  by: IAutoMovieMotionHumanBalance.Part;

  /**
   * The share of the full shift applied, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  weight: number;

  /**
   * The instant it starts.
   */
  from: IAutoMovieMotionHumanBalance.IBound;

  /**
   * The instant it ends.
   */
  to: IAutoMovieMotionHumanBalance.IBound;

  /**
   * The blend durations in seconds, zero at each end if omitted.
   */
  ramp: IAutoMovieMotionHumanBalance.IRamp;
}
