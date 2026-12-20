/**
 * Release both hands while the engaged sites stay closed.
 */
export interface IAutoMovieMotionMovementClothClosureRelease {
  readonly type: "release";

  /** The film second the hands let go. */
  readonly start: number;

  /** The film second the pause ends, after `start`. */
  readonly end: number;
}
