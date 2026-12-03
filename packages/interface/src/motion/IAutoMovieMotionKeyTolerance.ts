/**
 * The largest error a reduced or lowered key set may show against its source,
 * per channel, at every sample of the reference grid that checks it.
 *
 * Knots are selected by subdivision against the source itself, never against
 * already-thinned keys, so the bound holds globally and errors do not
 * accumulate. A zero bound keeps every sample the source needs exactly; an
 * infinite bound keeps only the knots the operation always retains.
 */
export interface IAutoMovieMotionKeyTolerance {
  /**
   * Largest geodesic angle, in degrees, between a rotation channel's
   * interpolated value and its source.
   */
  rotation: number;

  /**
   * Largest distance, in metres, between a translation channel's interpolated
   * value and its source.
   */
  translation: number;
}
