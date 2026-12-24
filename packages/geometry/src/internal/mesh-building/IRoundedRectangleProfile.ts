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
   * Equal angular intervals per quarter circle.
   *
   * @minimum 1
   * @multipleOf 1
   */
  segments: number;
}
