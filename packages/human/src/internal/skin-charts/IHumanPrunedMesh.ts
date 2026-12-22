import type { IAutoMovieMesh } from "@automovie/interface";

/** Result of atomically pruning masked vertices from a prepared skin mesh. */
export interface IHumanPrunedMesh {
  /** New mesh containing only retained vertices and triangles referencing them. */
  readonly mesh: IAutoMovieMesh;

  /**
   * Scatter map from original vertex index to pruned vertex index, or `-1`
   * when the vertex was pruned.
   */
  readonly vertexMap: Int32Array;

  /** Original vertex index behind each retained vertex, ascending. */
  readonly retainedVertices: Int32Array;

  /** Original triangle index behind each retained triangle, ascending. */
  readonly retainedTriangles: Int32Array;

  /** Pruned coordinates array in lockstep when source coordinates were supplied. */
  readonly coordinates?: Float64Array;

  /** Count of removed vertices. */
  readonly droppedVertices: number;

  /** Count of removed triangles referencing at least one pruned vertex. */
  readonly droppedTriangles: number;
}
