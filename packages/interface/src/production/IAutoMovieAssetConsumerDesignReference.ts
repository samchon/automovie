/** The `kind: "design-reference"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerDesignReference {
  /**
   * Observed plan, section, elevation, detail, or generated design study.
   *
   * The observation document owns this byte use; several buildings may cite
   * readings from one sheet. Registration permits the document to cite exact
   * image bytes and does not convert those bytes into built geometry.
   */
  kind: "design-reference";

  /** Exact design-reference document id observing these bytes. */
  id: string;
}
