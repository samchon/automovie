import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

/** One triangle's corner coordinates in corner order, with its box. */
export interface IMeshGapTriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  /** Triple in the input index buffer, before the hierarchy partitions it. */
  readonly ordinal: number;

  /** Corner coordinates in metres: x, y, z of each corner in turn. */
  corners: Float64Array;
}
