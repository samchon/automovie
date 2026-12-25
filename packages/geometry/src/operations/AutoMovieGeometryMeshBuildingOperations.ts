/**
 * Shared mesh building operations.
 *
 * @module
 */
export { revolveProfile } from "../internal/form-geometry/revolveProfile";
export type { IRoundedRectangleProfile } from "../internal/mesh-building/IRoundedRectangleProfile";
export { buildConvexHull } from "../internal/mesh-building/buildConvexHull";
export { buildPolyhedron } from "../internal/mesh-building/buildPolyhedron";
export { displaceSurface } from "../internal/mesh-building/displaceSurface";
export { emptyMeshTarget } from "../internal/mesh-building/emptyMeshTarget";
export { mergeMeshParts } from "../internal/mesh-building/mergeMeshParts";
export { mergeMeshes } from "../internal/mesh-building/mergeMeshes";
export { meshOf } from "../internal/mesh-building/meshOf";
export { pushFlatTriangle } from "../internal/mesh-building/pushFlatTriangle";
export { revolveMeridians } from "../internal/mesh-building/revolveMeridians";
export { roundedRectangleProfile } from "../internal/mesh-building/roundedRectangleProfile";
export { transformMesh } from "../internal/mesh-building/transformMesh";
export { extrudePlanarRegion } from "../internal/planar-region/extrudePlanarRegion";
