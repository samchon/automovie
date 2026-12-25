/**
 * Shared mesh separation operations.
 *
 * @module
 */
export type { IMeshGapSurface } from "../internal/mesh-separation/IMeshGapSurface";
export type { IPointMeshGapProbe } from "../internal/mesh-separation/IPointMeshGapProbe";
export { markMeshClearance } from "../internal/mesh-clearance/markMeshClearance";
export { measureMeshClearance } from "../internal/mesh-clearance/measureMeshClearance";
export { minimizeMeshClearance } from "../internal/mesh-clearance/minimizeMeshClearance";
export { createPointMeshGapProbe } from "../internal/mesh-separation/createPointMeshGapProbe";
export { locateMeshGap } from "../internal/mesh-separation/locateMeshGap";
export { locatePointMeshGap } from "../internal/mesh-separation/locatePointMeshGap";
export { prepareMeshGapSurface } from "../internal/mesh-separation/prepareMeshGapSurface";
export { triangleDistance2 } from "../internal/mesh-separation/triangleDistance2";
