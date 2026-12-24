/** A time with one constant change of acceleration. */
export interface ITimingSegment {
  readonly seconds: number;

  /** Acceleration at its begin. */
  readonly acceleration: number;

  /** Change of acceleration per second. */
  readonly jerk: number;
}
