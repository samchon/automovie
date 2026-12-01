import type { IAutoMovieFontSourceAsset } from "./IAutoMovieFontSourceAsset";
import type { IAutoMovieFontSourceEmbedded } from "./IAutoMovieFontSourceEmbedded";

/**
 * Where a shot's font bytes come from: a font the production builds in its own
 * code, or a licensed font file it holds as a project asset.
 *
 * A closed union on `kind`. `engine` admission checks only what the record
 * states: unique ids, the required fields, and for an asset its ledger
 * licence and `"font"` use. `render`, or a host that calls `engine` itself,
 * decodes the bytes with the `ingest` TrueType decoder before any frame is
 * drawn and refuses with the decoder's diagnostic.
 */
export type IAutoMovieFontSource =
  | IAutoMovieFontSourceEmbedded
  | IAutoMovieFontSourceAsset;
