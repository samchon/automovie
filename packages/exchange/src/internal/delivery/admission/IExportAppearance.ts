import type {
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModelPart,
} from "@automovie/interface";

/** Per-model lookup retained only until the writer resolves material bindings. */
export interface IExportAppearance {
  /** Union of requested surfaces in model order. Omitted for the whole model. */
  readonly selectedParts?: IAutoMovieModelPart[];

  /**
   * File of an external appearance, which must never be replaced by its measurement
   * proxy. Null if the model is imported and names none. Omitted for authored geometry.
   */
  readonly externalAsset?: string | null;

  /** Materials keyed by their unique model-local IDs. */
  readonly materials: ReadonlyMap<string, IAutoMovieMaterial>;

  /** Embedded images keyed by their unique model-local IDs. */
  readonly images: ReadonlyMap<string, IAutoMovieImage>;
}
