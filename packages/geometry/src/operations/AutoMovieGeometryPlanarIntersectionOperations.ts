/**
 * Shared planar intersection operations.
 *
 * @module
 */
export { intersectConvexPolygons } from "../internal/planar-intersection/intersectConvexPolygons";
export { planarCross } from "../internal/planar-intersection/planarCross";
export { pointInPlanarRing } from "../internal/planar-intersection/pointInPlanarRing";
export { pointInTupleRing } from "../internal/planar-intersection/pointInTupleRing";
export { segmentsCrossProperly2D } from "../internal/planar-intersection/segmentsCrossProperly2D";
export { tupleSegmentsMeet } from "../internal/planar-intersection/tupleSegmentsMeet";
export { segmentsTouch as planarSegmentsMeet } from "../internal/planar-outline/segmentsTouch";
export { planarRingFailure } from "../internal/planar-region/planarRingFailure";
