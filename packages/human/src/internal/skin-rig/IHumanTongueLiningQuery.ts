import type { IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

/**
 * Fixed-topology open-sheet signed distance query for the oral lining that
 * refits posed vertex positions bottom-up in `O(F)` across speech visemes
 * instead of rebuilding topology and BVH per viseme.
 */
export interface IHumanTongueLiningQuery {
  /** Update triangle geometry, angle-weighted pseudonormals and BVH bounds for `positions`. */
  refit(positions: ArrayLike<number>): void;
  /** Nearest oriented surface query matching `AutoMovieCoreGeometry.createSignedMeshQuery(..., { boundary: "open" })`. */
  query(point: readonly number[]): IAutoMovieSignedMeshQueryHit;
  /**
   * Zero-allocation admissibility check matching `hit.boundary || hit.signedDistance >= clearance`
   * on `query([px, py, pz])` without allocating a hit record or normalizing the pseudonormal.
   */
  isAdmissible(
    px: number,
    py: number,
    pz: number,
    clearance: number,
  ): boolean;
  /**
   * Zero-allocation distance query pruned by `maxDistance`, writing the unit
   * angle-weighted pseudonormal into `outNormal[0..2]` when provided and a
   * surface point lies within `maxDistance`. Returns `Infinity` when every
   * triangle lies beyond `maxDistance`.
   */
  queryWithin(
    px: number,
    py: number,
    pz: number,
    maxDistance: number,
    outNormal?: Float64Array,
  ): number;
}
