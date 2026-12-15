/**
 * A rest-to-rest move over a stated window on the minimum-jerk quintic `from
 *
 * - (to - from)(10 u^3 - 15 u^4 + 6 u^5)`, `u` the share of the window elapsed
 *   (Flash and Hogan, J. Neurosci. 5(7):1688-1703, 1985).
 */
export interface IAutoMovieMotionProfileMinimumJerk {
  /** The discriminator. */
  type: "minimum-jerk";

  /** The value at and before `start`, in the joint's unit. */
  from: number;

  /** The value at and after `end`, in the joint's unit. */
  to: number;

  /** The film second the move begins. */
  start: number;

  /** The film second the move ends, later than `start`. */
  end: number;
}
