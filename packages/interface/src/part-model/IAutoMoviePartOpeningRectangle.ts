/** A rectangular cut centred on the opening's vertical axis. */
export interface IAutoMoviePartOpeningRectangle {
  readonly type: "rectangle";

  /**
   * Width along local X in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly width: number;

  /**
   * Height from the sill along local +Y in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly height: number;

  /**
   * Signed offset of the bottom edge from the opening's origin along local
   * +Y in metres. Omit for zero. Only the cut moves, leaving the mount fixed.
   */
  readonly sill?: number;
}
