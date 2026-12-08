/**
 * Actual numeric panel data used by the aggregation algorithm.
 *
 * Start seconds order ties; value and absolute error use the integrand's
 * output coordinates. Reuses the actual quadrature panel's numeric estimates
 * without physical or action vocabulary. The aggregate needs only time
 * ordering, values and error components, while the panel producer retains its
 * own sample data. No guessed curve, body identity or success marker enters
 * the panel contract.
 */
export interface IPanel {
  /**
   * First second, ordering exact-score ties.
   */
  start: number;
  /**
   * Finite corrected integral coordinates.
   */
  value: readonly number[];
  /**
   * Absolute componentwise truncation estimates.
   */
  error: readonly number[];
}
