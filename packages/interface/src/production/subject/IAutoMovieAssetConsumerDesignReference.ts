/** The `kind: "design-reference"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerDesignReference {
  /**
   * Document a design was made from, such as a plan, a costume sketch or a
   * photograph.
   *
   * The document's provenance record owns this byte use; several designs may
   * cite one sheet. Registration permits the record to cite the exact bytes and
   * does not turn them into geometry.
   */
  kind: "design-reference";

  /** Id of the provenance record whose digest these bytes have. */
  id: string;
}
