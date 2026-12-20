import { intersectConvexPolygons as internalIntersectConvexPolygons } from "../internal/planar-intersection/intersectConvexPolygons";
import { planarCross as internalPlanarCross } from "../internal/planar-intersection/planarCross";
import { planarSegmentsMeet as internalPlanarSegmentsMeet } from "../internal/planar-intersection/planarSegmentsMeet";
import { pointInPlanarRing as internalPointInPlanarRing } from "../internal/planar-intersection/pointInPlanarRing";
import { pointInTupleRing as internalPointInTupleRing } from "../internal/planar-intersection/pointInTupleRing";
import { segmentsCrossProperly2D as internalSegmentsCrossProperly2D } from "../internal/planar-intersection/segmentsCrossProperly2D";
import { tupleSegmentsMeet as internalTupleSegmentsMeet } from "../internal/planar-intersection/tupleSegmentsMeet";

/** Shared planar intersection operations. */
export namespace AutoMovieGeometryPlanarIntersectionOperations {
  /**
   * Clip two convex XY polygons in one unit, retaining the subject's winding.
   *
   * Both windings are accepted. A zero-area boundary yields an empty result.
   * Point and line contacts may survive. Supply well-scaled convex rings.
   * Unrepresentable distances and coordinates yield a geometry finding.
   */
  export const intersectConvexPolygons = internalIntersectConvexPolygons;
  export const planarCross = internalPlanarCross;
  export const planarSegmentsMeet = internalPlanarSegmentsMeet;
  export const pointInPlanarRing = internalPointInPlanarRing;
  export const pointInTupleRing = internalPointInTupleRing;
  export const segmentsCrossProperly2D = internalSegmentsCrossProperly2D;
  export const tupleSegmentsMeet = internalTupleSegmentsMeet;
}
