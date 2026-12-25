/** Dimensions of a centred XY profile in metres. */
export interface IRoundedRectangleProfile {
  /**
   * X span.
   *
   * @exclusiveMinimum 0
   */
  width: number;
  /**
   * Y span.
   *
   * @exclusiveMinimum 0
   */
  height: number;
  /**
   * Corner radius through half the shorter span.
   *
   * @minimum 0
   */
  radius: number;
  /**
   * Largest distance between a corner's arc and the chords drawn for it.
   *
   * @exclusiveMinimum 0
   */
  deviation: number;
}
