/**
 * Shared mesh separation operations.
 *
 * @module
 */
export { markMeshClearance } from "../internal/mesh-clearance/markMeshClearance";
export { measureMeshClearance } from "../internal/mesh-clearance/measureMeshClearance";
export { minimizeMeshClearance } from "../internal/mesh-clearance/minimizeMeshClearance";
export { boundConvexSeparation } from "../internal/mesh-separation/boundConvexSeparation";
export { boundProjectionSeparation } from "../internal/mesh-separation/boundProjectionSeparation";
export { boundTriangleAttachmentContact } from "../internal/mesh-separation/boundTriangleAttachmentContact";
export { createMeshSeparationQuery } from "../internal/mesh-separation/createMeshSeparationQuery";
export { locateMeshGap } from "../internal/mesh-separation/locateMeshGap";
export { measureProjectionIntervals } from "../internal/mesh-separation/measureProjectionIntervals";
export { prepareMeshGapSurface } from "../internal/mesh-separation/prepareMeshGapSurface";
export { prepareMeshSeparationQuery } from "../internal/mesh-separation/prepareMeshSeparationQuery";
export { triangleDistance2 } from "../internal/mesh-separation/triangleDistance2";
