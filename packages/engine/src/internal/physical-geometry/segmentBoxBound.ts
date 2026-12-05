import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A lower bound on the signed distance from a segment to a shape inside an
 * axis-aligned box, metres: the distance between the box and the segment's own
 * box (FCL's `AABB<S>::distance`, fcl ae86ecd,
 * include/fcl/math/bv/AABB-inl.h), less `SLACK`. The segment lies in its box
 * and the shape in its bounds, so where the boxes are apart the segment lies
 * outside the shape, its signed distance is its distance, and no point of it
 * lies nearer the shape than the boxes' distance; the slack keeps the bound
 * below a computed distance whatever the rounding of either. Where the boxes
 * meet, the segment may enter the shape, whose signed distance is then
 * negative to any depth, so the bound is negative infinity.
 *
 * A distance query that keeps the least distance found so far reads only the
 * candidates whose bound lies below it, as FCL's distance broad phase does
 * (`DynamicAABBTreeCollisionManager::distanceRecurse_`,
 * include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h:309-342).
 */
export function segmentBoxBound(
  box: IAutoMoviePhysicalShapeBounds.IResult,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const x: number = gap(
    Math.min(a.x, b.x),
    Math.max(a.x, b.x),
    box.min.x,
    box.max.x,
  );
  const y: number = gap(
    Math.min(a.y, b.y),
    Math.max(a.y, b.y),
    box.min.y,
    box.max.y,
  );
  const z: number = gap(
    Math.min(a.z, b.z),
    Math.max(a.z, b.z),
    box.min.z,
    box.max.z,
  );
  const squared: number = x * x + y * y + z * z;
  return squared > 0 ? Math.sqrt(squared) - SLACK : -Infinity;
}

/**
 * The gap between two intervals along one axis, zero where they overlap.
 */
function gap(amin: number, amax: number, bmin: number, bmax: number): number {
  if (amin > bmax) return bmax - amin;
  if (bmin > amax) return amax - bmin;
  return 0;
}

/**
 * How far below the boxes' distance the bound lies, metres: far above the
 * rounding of the bound and of the exact distance readers at scene scale
 * (about a picometre at a kilometre), far below any distance a caller
 * compares.
 */
const SLACK: number = 1e-9;
