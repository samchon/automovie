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
}
