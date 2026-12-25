/**
 * Signed geometric distance query against one region's posed skin surface
 * using exact closest-triangle Euclidean distance (Ericson 2005 §5.1.5) and
 * hierarchical order-2 Fast Winding Numbers (Barill et al. SIGGRAPH 2018;
 * SideFX `UT_SolidAngle`, MIT License) on a bottom-up refitted static AABB BVH
 * (Bullet GImpact / FCL).
 *
 * @reference [libigl](https://github.com/libigl/libigl): the fast winding numbers of
 * its `UT_SolidAngle`
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the refitted box
 * hierarchy
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the refitted box
 * hierarchy
 */
export interface IRegionSurfaceQuery {
  /** Whether the region submesh has open cut-rim boundary loops (`true` for joint-cut limbs). */
  readonly open: boolean;
  /** Refit posed AABB bounds and order-2 solid-angle multipole moments once for the current pose. */
  refit(positions: ArrayLike<number>): void;
  /**
   * Globally C0-continuous signed geometric distance from posed point
   * `(x, y, z)` to this region's posed skin: positive outside, negative inside.
   * On closed meshes equals exact `±dist(q, skin)`; across open cut rims scales
   * continuously as `clamp(1 - 2w(q), -1, 1) * dist(q, skin)` across the
   * harmonic `w = 0.5` minimal-surface closure with zero synthetic cap triangles.
   *
   * @param limit Distance, zero or more, from which on the caller needs no value: a
   *   result below it is exact, and any other is only no smaller than it.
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
    limit?: number,
  ): number;
  /**
   * Whether `signedDistance` reaches `limit` at every point of a ball.
   *
   * It may answer false for a ball that does. A caller then asks its points.
   */
  clears(
    x: number,
    y: number,
    z: number,
    radius: number,
    positions: ArrayLike<number>,
    limit: number,
  ): boolean;
}
