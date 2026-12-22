/**
 * General single-DOF third-order (jerk-limited) move with arbitrary boundary
 * velocity, boundary acceleration, and optional asymmetric limits.
 *
 * Adapted from pantor/ruckig@14c9814ff0 (MIT).
 */
export interface IGeneralJerkMove {
  readonly from: number;
  readonly to: number;
  readonly fromVelocity: number;
  readonly toVelocity: number;
  readonly fromAcceleration: number;
  readonly toAcceleration: number;
  /** Positive upper velocity bound in coordinate units per second. */
  readonly maxVelocity: number;
  /** Negative lower velocity bound; defaults to `-maxVelocity`. */
  readonly minVelocity?: number;
  /** Positive upper acceleration bound in coordinate units per second squared. */
  readonly maxAcceleration: number;
  /** Negative lower acceleration bound; defaults to `-maxAcceleration`. */
  readonly minAcceleration?: number;
  /** Positive symmetric jerk bound in coordinate units per second cubed. */
  readonly maxJerk: number;
}
