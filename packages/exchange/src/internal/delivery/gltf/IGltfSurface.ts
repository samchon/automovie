import type { IAutoMovieExportOutcome } from "@automovie/interface";

import type { IGltfUvBinding } from "./IGltfUvBinding";

/** A written material and what a mesh has to supply for it. */
export interface IGltfSurface {
  /** Entry of the material table. */
  readonly index: number;

  /**
   * What each coordinate set of the file holds, by its number. The unmapped sets come
   * first in the order of the source. Empty for a material without textures.
   */
  readonly coordinates: readonly IGltfUvBinding[];

  /** The coordinates whose axes the tangents follow, if the material needs any. */
  readonly frame: IGltfUvBinding | null;

  /** What each member became. Addresses start below the part that cites the material. */
  readonly outcomes: readonly IAutoMovieExportOutcome[];
}
