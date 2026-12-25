/**
 * Author-supplied scalar window in millimetres along a Recovery sweep.
 *
 * Exchanged endpoints are put in order. A window without a width restricts
 * nothing. Both are told in the findings of the result.
 */
export interface IAutoMovieRecoveryScalarWindow {
  /** Lower endpoint, in millimetres. */
  readonly lowerMm: number;
  /** Upper endpoint, in millimetres. */
  readonly upperMm: number;
}
