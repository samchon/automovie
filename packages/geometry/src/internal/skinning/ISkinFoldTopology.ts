import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Immutable rest seam groups and directed welded neighbor CSR for a mesh or
 * local fold patch, reusable across ordinary and wider skin fold preparations.
 */
export interface ISkinFoldTopology {
  /** Immutable source arrays. Replacing a connectivity array invalidates adjacency. */
  readonly source?: Pick<IAutoMovieMesh, "positions" | "indices" | "physicalVertices">;

  /** Number of vertices in the source mesh or patch. */
  readonly vertexCount: number;

  /** Number of triangle indices in the source mesh or patch. */
  readonly indexCount: number;

  /** Physical point index for each vertex (`0 .. groupCount - 1`). */
  readonly groupOf: Int32Array;

  /** CSR offsets into `groupVertices`, length `groupCount + 1`. */
  readonly groupOffsets: Int32Array;

  /** Vertices sharing each rest point, in ascending vertex order. */
  readonly groupVertices: Int32Array;

  /** CSR offsets into `neighbors`, length `groupCount + 1`. */
  readonly neighborOffsets: Int32Array;

  /** Deduplicated directed neighbor group indices per group in first-seen triangle order. */
  readonly neighbors: Int32Array;
}
