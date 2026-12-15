/**
 * Endpoint data for a fixed-step Hermite interval.
 *
 * Membership is `start <= t && t < end`. All four vectors use the same state
 * component order.
 */
export interface IAutoMovieMotionTrajectoryInterval {
  /** First knot, in seconds on the integration clock. */
  start: number;
  /** Next knot, in seconds on the same clock. */
  end: number;
  /** State at the first knot. */
  startState: readonly number[];
  /** State at the next knot. */
  endState: readonly number[];
  /** Vector derivative at the first knot, in component units per second. */
  first: readonly number[];
  /** Vector derivative at the next knot, in component units per second. */
  last: readonly number[];
}
