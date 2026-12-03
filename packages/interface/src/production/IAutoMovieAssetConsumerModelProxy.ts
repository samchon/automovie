/** The `kind: "model-proxy"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerModelProxy {
  /** Byte-authored deterministic proxy owned by one external model. */
  kind: "model-proxy";

  /** Exact path of the owning hero model asset. */
  id: string;
}
