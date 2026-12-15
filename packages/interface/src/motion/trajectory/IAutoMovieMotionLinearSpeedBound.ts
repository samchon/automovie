import type { IAutoMovieMotionInterval } from "../schedule/IAutoMovieMotionInterval";

/** A material-point speed bound over a closed span on the query clock. */
export interface IAutoMovieMotionLinearSpeedBound extends IAutoMovieMotionInterval {
  /** Conservative metres per second for every point of the collider. */
  readonly speed: number;
}
