import type { IAutoMovieFontSourceAsset } from "./IAutoMovieFontSourceAsset";
import type { IAutoMovieFontSourceEmbedded } from "./IAutoMovieFontSourceEmbedded";

/**
 * Where a shot's font bytes come from: built by the production's code or a
 * licensed font asset.
 *
 * The renderer decodes the bytes before it draws. A font that was read around a broken
 * part is used, with a finding. A source without a readable font leaves the other
 * fonts usable.
 */
export type IAutoMovieFontSource =
  | IAutoMovieFontSourceEmbedded
  | IAutoMovieFontSourceAsset;
