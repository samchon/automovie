/** The `kind: "font"` variant of `IAutoMovieAssetConsumer`. */
export interface IAutoMovieAssetConsumerFont {
  /**
   * Licensed TrueType font file a shot's `"asset"` font source names. Its
   * provenance must carry `license`, which font admission requires.
   */
  kind: "font";

  /** Exact font source id. */
  id: string;
}
