/**
 * A fresh integral snapshot and borrowed roundoff for one current tree state.
 *
 * Values and additional aggregation roundoff retain the original output
 * units; value is a fresh snapshot and roundoff is borrowed from the tree
 * that was read. Separates numerical accumulation error from the panel
 * truncation estimator instead of hiding it in a physical tolerance. The
 * quadrature caller uses both arrays only while judging the current integral.
 * Neither borrowed array can certify a continuous integrand or final flight
 * error.
 */
export interface IRead {
  /**
   * Fresh snapshot of the current pairwise integral sum, read-only for
   * callbacks.
   */
  value: readonly number[];
  /**
   * Outward bound on new aggregate-addition roundoff, in the same units.
   */
  roundoff: readonly number[];
}
