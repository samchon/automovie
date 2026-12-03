/** The `kind: "scene-environment"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerSceneEnvironment {
  /** Equirectangular image lighting the scene of one compiled shot. */
  kind: "scene-environment";

  /** Exact shot id whose scene environment names this image. */
  id: string;
}
