import type {
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModelPart,
} from "@automovie/interface";

/** Per-model lookup retained only until the writer resolves material bindings. */
export interface IExportAppearance {
  /** Union of requested surfaces in model order. Omitted for the whole model. */
  readonly selectedParts?: IAutoMovieModelPart[];

  /** An external appearance must never be replaced by its measurement proxy. */
  readonly externalAsset?: string;

  /** Materials keyed by their unique model-local IDs. */
  readonly materials: ReadonlyMap<string, IAutoMovieMaterial>;

  /** Embedded images keyed by their unique model-local IDs. */
  readonly images: ReadonlyMap<string, IAutoMovieImage>;
}
