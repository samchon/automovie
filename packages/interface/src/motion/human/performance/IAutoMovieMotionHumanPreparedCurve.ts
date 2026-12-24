/**
 * A prepared curve as data on shared key times. It holds no function, so
 * reading it cannot prepare anything.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedCurve {
  /**
   * Strictly increasing action seconds, one more than the segments.
   * Internal playback can translate distinct cuts onto one film second
   * after the opening span. The later segment owns that second.
   */
  times: readonly number[];

  /** Values per key: 1 for a number, 3 for a vector, 4 for a quaternion. */
  width: 1 | 3 | 4;

  /** Degree of every segment, including degree six for an integrated quintic rate. */
  degree: 0 | 1 | 3 | 5 | 6;

  /**
   * Coefficients by segment, then by value, then by ascending power of the
   * segment's own seconds. A quaternion segment holds a rotation vector from
   * its first key, whose quaternion is in `origins`.
   */
  coefficients: readonly number[];

  /** Each rotation segment's first quaternion, `x, y, z, w`; absent otherwise. */
  origins?: readonly number[];

  /** A root position curve encoded directly between consecutive minimum-jerk stops. */
  minimumJerk?: true;

  /**
   * Exact values of a scalar stop curve, one per key time in the scalar's
   * own unit. The reader uses a bounded minimum-jerk share between adjacent
   * stops to preserve strict articulation limits. Ordinary curves omit them.
   */
  stops?: readonly [first: number, second: number, ...following: number[]];
}
