/** A cut with its bottom midpoint at the opening's origin. */
export interface IAutoMoviePartOpeningRectangle {
  readonly type: "rectangle";

  /**
   * Width along local X in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly width: number;

  /**
   * Height above the origin along local +Y in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly height: number;
}
