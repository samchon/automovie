import type { IAutoMovieImplicitRegion } from "@automovie/interface";

/** Model-space input the shared region index indexes. */
export interface IImplicitRegionIndexInput {
  /** Every fitted contact region, indexed by region number. */
  regions: readonly IAutoMovieImplicitRegion[];
  /** Rest positions `[x, y, z, ...]` in metres. */
  restPositions: ArrayLike<number>;
  /** Each vertex's region, or -1. */
  vertexRegions: ArrayLike<number>;
  /** Optional triangle indices; absence falls surfaces back to point clouds. */
  indices?: ArrayLike<number> | null;
  /** Optional rest outward vertex normals for triangle orientation voting. */
  restNormals?: ArrayLike<number> | null;
  /**
   * Farthest that the surface of a sampled field may stand off between its
   * samples, metres. The samples along each axis follow from it. One millimetre
   * by default, as for a drawn curve.
   *
   * @exclusiveMinimum 0
   */
  deviation?: number;
}
