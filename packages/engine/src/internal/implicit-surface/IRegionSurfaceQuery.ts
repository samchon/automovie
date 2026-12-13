/**
 * Signed geometric distance query against one region's posed skin surface
 * (Bærentzen & Aanæs 2005 angle-weighted pseudonormal on a Bullet GImpact /
 * FCL bottom-up refitted static BVH).
 */
export interface IRegionSurfaceQuery {
  /** Refit posed bounds and pseudonormals once for the current pose. */
  refit(positions: ArrayLike<number>): void;
  /**
   * Signed geometric distance from posed point `(x, y, z)` to this region's
   * posed skin: positive outside, negative inside. When `hit` (length >= 4)
   * is provided, writes `[nx, ny, nz, isCap]` where `(nx, ny, nz)` is the unit
   * outward pseudonormal at the closest feature and `isCap` is `1` when the
   * closest primitive is a synthetic cut-rim cap triangle (`0` for real skin).
   */
  signedDistance(
    x: number,
    y: number,
    z: number,
    positions: ArrayLike<number>,
    fieldGrad?: (
      x: number,
      y: number,
      z: number,
      out: Float64Array,
    ) => number,
    hit?: Float64Array,
  ): number;
}
