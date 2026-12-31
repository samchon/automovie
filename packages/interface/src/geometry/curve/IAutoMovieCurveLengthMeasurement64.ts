/**
 * Physical curve length from quadrature with the error that its reader can state.
 *
 * The reader of cubic curves knows the whole curve and bounds the error. The
 * callback reader reports its interval proof separately from the estimate.
 */
export interface IAutoMovieCurveLengthMeasurement64 {
  /** Integral of the original physical speed, mm. */
  lengthMm: number;
  /**
   * Error of the length, mm.
   *
   * For a cubic curve this is an upper bound that includes rounding. It exceeds
   * the permitted deviation only by what rounding leaves unresolved.
   *
   * For callback pieces this is an estimate: the sum of the differences between
   * each part and its two halves, or the whole length of a part too narrow to
   * halve. A feature between the nodes of both can escape it.
   */
  differenceMm: number;
}
