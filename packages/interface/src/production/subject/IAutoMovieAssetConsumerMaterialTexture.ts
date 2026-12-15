/** The `kind: "material-texture"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerMaterialTexture {
  /**
   * Image bound by one compiled material's PBR texture slots.
   *
   * The model owns this consumer address: one image can serve several slots
   * of several model materials (an ORM map carries occlusion, roughness and
   * metalness), without requiring a ledger entry for every slot using the
   * same bytes.
   */
  kind: "material-texture";

  /** Exact compiled model id whose materials bind this image. */
  id: string;
}
