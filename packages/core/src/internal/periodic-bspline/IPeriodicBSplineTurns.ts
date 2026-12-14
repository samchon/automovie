/** Cosine and sine of `2 pi q k / N`, row q of N entries each. */
export interface IPeriodicBSplineTurns {
  /** Row-major cos(2pi_q_k/N), N entries per frequency row. */
  cos: Float64Array;

  /** Matching row-major sine values. */
  sin: Float64Array;
}
