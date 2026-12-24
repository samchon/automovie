/**
 * Physical curve length from quadrature on parts and on their halves.
 *
 * View-section, cubic and arbitrary-piece readers return the finer integral and
 * its absolute difference from the coarser one, both in millimetres. The
 * difference is a numerical observation. Both rules can miss narrow features
 * and piece errors can cancel. The returned record owns two scalars.
 */
export interface IAutoMovieCurveLengthMeasurement64 {
  /** Integral of the original physical speed on the finer parts, mm. */
  lengthMm: number;
  /** Absolute difference from the coarser parts, mm; not a bound. */
  differenceMm: number;
}
