/** Settings of the master's true-peak limiter. */
export interface ITruePeakLimiterSettings {
  /** Decibels between the maximum true peak and the limiter's ceiling. */
  ceilingMarginDb: number;

  /** Look-ahead and attack ramp length, in seconds. */
  lookAheadSeconds: number;

  /** Release time constant, in seconds. */
  releaseSeconds: number;
}
