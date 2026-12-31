/**
 * All numbers of a pose that follow cubics, with their rates: three of the root's place, the four of its attitude
 * before they are brought to unit length, and one for each coordinate.
 */
export interface IClipRow {
  readonly numbers: Float64Array;

  /** Rates behind the second. */
  readonly leaving: Float64Array;

  /** Rates before it. */
  readonly arriving: Float64Array;
}
