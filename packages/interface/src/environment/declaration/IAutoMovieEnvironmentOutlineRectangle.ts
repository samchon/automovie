/** A rectangle along the plan's axes. Its edges are named `-x`, `+x`, `-z`, `+z`. */
export interface IAutoMovieEnvironmentOutlineRectangle {
  /** Discriminator. */
  type: "rectangle";

  /** Least `x`, metres. */
  x: number;

  /** Least `z`, metres. */
  z: number;

  /**
   * Size along `+X`, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Size along `+Z`, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;
}
