/** A level deck. Between ends at different heights it slopes, with a finding. */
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
