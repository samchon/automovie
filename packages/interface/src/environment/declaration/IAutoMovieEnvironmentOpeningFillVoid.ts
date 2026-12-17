/** Nothing: an open passage or a bare window hole. */
export interface IAutoMovieEnvironmentOpeningFillVoid {
  /** Discriminator. */
  type: "void";

  /**
   * Width along the wall, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Height above the sill, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;
}
