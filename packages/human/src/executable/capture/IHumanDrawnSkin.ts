/** The body one live instance draws, read back at prepared vertices. */
export interface IHumanDrawnSkin {
  /**
   * Drawn positions, three per prepared vertex, metres in the body's frame.
   * Only vertices passed to `read` are current.
   */
  readonly positions: Float64Array;

  /**
   * Refuse a body that no longer draws the prepared skin.
   *
   * @throws {Error} After the instance is disposed or reshaped, or the skin or
   *   a drawn piece is replaced by another.
   */
  check(): void;

  /** Read the named prepared vertices as they are drawn now. */
  read(vertices: ArrayLike<number>): void;
}
