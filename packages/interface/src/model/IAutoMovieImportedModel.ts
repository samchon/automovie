import type { IAutoMovieImportedModelAsset } from "./IAutoMovieImportedModelAsset";
import type { IAutoMovieImportedModelLod } from "./IAutoMovieImportedModelLod";

/**
 * The files that draw an imported model of any kind.
 */
export interface IAutoMovieImportedModel {
  /** Exact manifest-owned detail members, finest first. */
  lod: IAutoMovieImportedModelLod[];

  /** Every model, sidecar and proxy byte identity this binding may request. */
  assets: IAutoMovieImportedModelAsset[];
}
