import type { IAutoMovieAssetProvenance } from "./IAutoMovieAssetProvenance";

/**
 * The asset records of a project, read for one production. A file is admitted
 * by a record of its path that holds a use in that production.
 */
export interface IAutoMovieAssetLedger {
  /** Exact production id that the uses of the records name. */
  readonly production: string;

  /** The records of the project. An empty list means that no file is recorded. */
  readonly assets: readonly IAutoMovieAssetProvenance[];
}
