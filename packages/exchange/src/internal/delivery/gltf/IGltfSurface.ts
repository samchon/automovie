import type { IAutoMovieExportOutcome } from "@automovie/interface";

import type { IGltfUvMap } from "./IGltfUvMap";

/** A written material and what a mesh has to supply for it. */
export interface IGltfSurface {
  /** Entry of the material table. */
  readonly index: number;

  /**
   * Coordinate sets by number, each a map of the source's set or `null` for the set
   * itself. Empty for a material without textures.
   */
  readonly coordinates: readonly (IGltfUvMap | null)[];

  /** The coordinates whose axes the tangents follow, if the material needs any. */
  readonly frame: Record<"map", IGltfUvMap | null> | null;

  /** What each member became. Addresses start below the part that cites the material. */
  readonly outcomes: readonly IAutoMovieExportOutcome[];
}
