/**
 * Shared mesh building operations.
 *
 * @module
 */
export { revolveProfile } from "../internal/form-geometry/revolveProfile";
export type { IRoundedRectangleProfile } from "../internal/mesh-building/IRoundedRectangleProfile";
export { buildConvexHull } from "../internal/mesh-building/buildConvexHull";
export { buildDiscMesh } from "../internal/mesh-building/buildDiscMesh";
export { buildPolyhedron } from "../internal/mesh-building/buildPolyhedron";
export { buildRevolvedSpineIndices } from "../internal/mesh-building/buildRevolvedSpineIndices";
export { cutTetrahedralCell } from "../internal/mesh-building/cutTetrahedralCell";
export { displaceSurface } from "../internal/mesh-building/displaceSurface";
export { emptyMeshTarget } from "../internal/mesh-building/emptyMeshTarget";
export { mergeMeshParts } from "../internal/mesh-building/mergeMeshParts";
export { mergeMeshes } from "../internal/mesh-building/mergeMeshes";
export { meshOf } from "../internal/mesh-building/meshOf";
export { prepareMeshSeat } from "../internal/mesh-building/prepareMeshSeat";
export { pushFlatTriangle } from "../internal/mesh-building/pushFlatTriangle";
export { revolveMeridians } from "../internal/mesh-building/revolveMeridians";
export { roundedRectangleProfile } from "../internal/mesh-building/roundedRectangleProfile";
export { transformMesh } from "../internal/mesh-building/transformMesh";
export { writeRevolvedSpineSurface } from "../internal/mesh-building/writeRevolvedSpineSurface";
export { extrudePlanarRegion } from "../internal/planar-region/extrudePlanarRegion";
