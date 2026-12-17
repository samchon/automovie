/** A level deck. Ends at different heights are refused. */
export interface IAutoMovieEnvironmentPassageFormBridge {
  /** Discriminator. */
  type: "bridge";

  /**
   * Thickness of the deck, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;
}
