/** Half-open interval `[start, end)` in seconds on one clock. */
export interface IAutoMovieMotionInterval {
  /** The first second, included. */
  readonly start: number;

  /** The second the interval ends at, excluded. */
  readonly end: number;
}
