/**
 * As fast as the limits allow.
 *
 * The limits are those of the rig and those stated here, whichever is lower.
 * The end follows from them. Units are metres, or degrees for a coordinate that
 * turns.
 */
export interface IAutoMovieStagingPaceFastest {
  /** The variant. */
  readonly type: "fastest";

  /**
   * Greatest speed, per second.
   *
   * @exclusiveMinimum 0
   */
  readonly speed?: number;

  /**
   * Greatest acceleration, per second squared.
   *
   * @exclusiveMinimum 0
   */
  readonly acceleration?: number;

  /**
   * Greatest braking, per second squared. Absent, the acceleration's limit.
   *
   * @exclusiveMinimum 0
   */
  readonly braking?: number;

  /**
   * Greatest change of acceleration, per second cubed. Absent, acceleration may
   * step.
   *
   * @exclusiveMinimum 0
   */
  readonly jerk?: number;
}
