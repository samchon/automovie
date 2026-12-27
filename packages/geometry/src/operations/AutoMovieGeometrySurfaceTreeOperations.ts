/**
 * Questions to the tree of a surface that moves: the nearest point, the triangles that come
 * near another surface, where a segment goes through and how often it goes round a point.
 *
 * @module
 */
export { countSurfaceTurns } from "../internal/surface-tree/countSurfaceTurns";
export { crossSegmentTriangle } from "../internal/surface-tree/crossSegmentTriangle";
export { poseRayHierarchy } from "../internal/surface-tree/poseRayHierarchy";
export { prepareNearestSurfaceSearch } from "../internal/surface-tree/prepareNearestSurfaceSearch";
export { visitRayHierarchyPairs } from "../internal/surface-tree/visitRayHierarchyPairs";
