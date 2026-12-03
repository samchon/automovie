/** The bracket's two ends read values of the same sign. */
export interface IAutoMovieRootSearchBracket {
  /** Discriminator of a refusal. */
  success: false;

  /** The refusal kind: no sign change between the two ends. */
  type: "bracket";
}
