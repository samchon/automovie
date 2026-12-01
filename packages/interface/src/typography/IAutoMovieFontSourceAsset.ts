/**
 * A licensed font file a user production supplies as a project asset. The
 * asset ledger's `digest` fixes the bytes; its provenance must carry
 * `license` and a `"font"` use whose id is this source's id. The decoded
 * `fsType` and licence names stay beside that licence so a review can compare
 * them; the comparison is descriptive.
 */
export interface IAutoMovieFontSourceAsset {
  /** Discriminator. */
  kind: "asset";

  /** Id a text layer's `font` cites, unique among the shot's fonts. */
  id: string;

  /** Canonical project-relative path of the font file in the asset ledger. */
  asset: string;
}
