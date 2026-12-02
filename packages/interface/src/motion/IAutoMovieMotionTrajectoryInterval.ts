/** One fixed Hermite interval's exact stored endpoint data. */
export interface IAutoMovieMotionTrajectoryInterval {
  /** First knot time, seconds. */
  start: number;
  /** Next knot time, seconds. */
  end: number;
  /** State at the first knot. */
  startState: readonly number[];
  /** State at the next knot. */
  endState: readonly number[];
  /** State derivative at the first knot. */
  first: readonly number[];
  /** State derivative at the next knot. */
  last: readonly number[];
}
