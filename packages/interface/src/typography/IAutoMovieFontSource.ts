import type { IAutoMovieFontSourceAsset } from "./IAutoMovieFontSourceAsset";
import type { IAutoMovieFontSourceEmbedded } from "./IAutoMovieFontSourceEmbedded";

/**
 * Where a shot's font bytes come from: built by the production's code or a
 * licensed font asset.
 *
 * `engine` admission checks the record's own fields. `render`, or a host
 * calling `engine`, decodes the bytes with the `ingest` TrueType decoder before
 * drawing and refuses on the decoder's diagnostic.
 */
export type IAutoMovieFontSource =
  | IAutoMovieFontSourceEmbedded
  | IAutoMovieFontSourceAsset;
