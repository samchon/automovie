/** A rectangle inside walls that nobody states. Its edges are `-x`, `+x`, `-z`, `+z`. */
export interface IAutoMovieEnvironmentRoomSpaceSize {
  /** Discriminator. */
  type: "size";

  /**
   * Free width along `+X`, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Free depth along `+Z`, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;
}
