import type { IAutoMovieMeshPhysicalVertices } from "@automovie/interface";

/** A mesh at rest and the regions it is split into. */
export interface IMeshRegionSurface {
  /** Rest positions, `[x, y, z, ...]`, metres. */
  positions: ArrayLike<number>;

  /** Three vertex numbers per triangle. */
  indices: ArrayLike<number>;

  /**
   * Physical source correspondence aligned with the vertices: vertices that
   * share a source are one point of the surface.
   */
  physicalVertices?: IAutoMovieMeshPhysicalVertices;

  /** Region names by region number. */
  regions: readonly string[];

  /** The region number of each vertex. */
  vertexRegions: Int32Array;
}
