/** The `kind: "surface-graphic"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerSurfaceGraphic {
  /**
   * Still image a surface graphic's `image` layer shows on a prop's face in
   * one compiled shot.
   */
  kind: "surface-graphic";

  /** Exact shot id whose surface graphics name this image. */
  id: string;
}
