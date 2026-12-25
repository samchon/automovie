import type {
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModelPart,
  IAutoMovieSkinRig,
} from "@automovie/interface";

/** Per-model lookup retained only until the writer resolves material bindings. */
export interface IExportAppearance {
  /** Union of requested surfaces in model order. Omitted for the whole model. */
  readonly selectedParts?: IAutoMovieModelPart[];

  /**
   * File of an external appearance, which must never be replaced by its measurement
   * proxy. Null if the model is imported and names none. Omitted for authored geometry
   * or after the external bytes have been decoded into parts.
   */
  readonly externalAsset?: string | null;

  /**
   * Decoded skin rig built from an external glTF asset when the model itself declares
   * no authored rig.
   */
  readonly externalRig?: IAutoMovieSkinRig | null;

  /** Materials keyed by their unique model-local IDs. */
  readonly materials: ReadonlyMap<string, IAutoMovieMaterial>;

  /** Embedded images keyed by their unique model-local IDs. */
  readonly images: ReadonlyMap<string, IAutoMovieImage>;

  /**
   * Raw image bytes decoded from an external glTF/GLB appearance, supporting PNG and
   * JPEG directly without a base64 round-trip.
   */
  readonly imageBytes?: ReadonlyMap<
    string,
    { readonly mimeType: string; readonly bytes: Uint8Array<ArrayBuffer> }
  >;

  /**
   * Default morph target weights decoded per part (`node.weights` ahead of
   * `mesh.weights`), used as a fallback when no explicit compiler weights are
   * supplied for that part.
   */
  readonly partMorphWeights?: ReadonlyMap<string, readonly number[]>;
}
