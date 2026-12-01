/** The `kind: "model-resource"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerModelResource {
  /** Sidecar or LOD bytes owned by one external-model asset. */
  kind: "model-resource";

  /** Exact path of the owning hero model asset. */
  id: string;
}
