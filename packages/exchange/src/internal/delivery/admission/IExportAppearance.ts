import type { IAutoMovieImage, IAutoMovieMaterial } from "@automovie/interface";

/** Per-model lookup retained only until the writer resolves material bindings. */
export interface IExportAppearance {
  /** Materials keyed by their unique model-local IDs. */
  readonly materials: ReadonlyMap<string, IAutoMovieMaterial>;

  /** Embedded images keyed by their unique model-local IDs. */
  readonly images: ReadonlyMap<string, IAutoMovieImage>;
}
