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
}
