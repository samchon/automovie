import type { IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

/**
 * Fixed-topology open-sheet signed distance query for the oral lining that
 * refits posed vertex positions bottom-up in `O(F)` across speech visemes
 * instead of rebuilding topology and BVH per viseme.
 */
export interface IHumanTongueLiningQuery {
  /** Update triangle geometry, angle-weighted pseudonormals and BVH bounds for `positions`. */
  refit(positions: ArrayLike<number>): void;
  /** Nearest oriented surface query matching `AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery(..., { boundary: "open" })`. */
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
   * surface point lies within `maxDistance`. The nearest triangle's index and
   * the surface point go to `outNearest` under the same condition. Returns
   * `Infinity` when every triangle lies beyond `maxDistance`. With `facing`,
   * only triangles whose normal meets it count.
   */
  queryWithin(
    px: number,
    py: number,
    pz: number,
    maxDistance: number,
    outNormal?: Float64Array,
    outNearest?: IHumanTongueLiningQuery.INearest,
    facing?: IHumanTongueLiningQuery.IFacing,
  ): number;
  /**
   * Prepare an exact nearest-surface query specialized for callers that discard
   * any vertex whose global closest triangle has `triReached[triangle] === 0`.
   * Returns the exact distance and writes `outNearest` when the global closest
   * triangle is reached, or returns `Infinity` when it is mathematically proven
   * that the global closest triangle is unreached.
   */
  prepareReachedQuery?(
    triReached: Uint8Array,
  ): (
    px: number,
    py: number,
    pz: number,
    outNearest: IHumanTongueLiningQuery.INearest,
  ) => number;
}
export namespace IHumanTongueLiningQuery {
  /** The direction a triangle's normal must keep to. */
  export interface IFacing {
    /** Unit direction as xyz. */
    readonly normal: Float64Array;
    /** Least cosine between the direction and a triangle's normal. */
    readonly cosine: number;
  }

  /** The nearest surface point and the triangle that carries it. */
  export interface INearest {
    /** Triangle index, the lowest among equally near triangles. */
    triangle: number;
    /** Surface point as xyz, in the mesh's frame and unit. */
    readonly point: Float64Array;
  }
}
