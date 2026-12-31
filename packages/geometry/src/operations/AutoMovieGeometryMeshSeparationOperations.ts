/**
 * Shared mesh separation operations.
 *
 * For a non-crossing pair, `measureTrianglePairGap` exposes the same search as
 * `triangleDistance2`, including its optional winning feature. Reuse a three-slot
 * scratch and an `IMeshGapWitness` across probes. Read the shares only after a
 * finite result. They identify a candidate direction for a separate support
 * bound, without certifying a positive separation on their own.
 *
 * @module
 */
export { markMeshClearance } from "../internal/mesh-clearance/markMeshClearance";
export { measureMeshClearance } from "../internal/mesh-clearance/measureMeshClearance";
export { minimizeMeshClearance } from "../internal/mesh-clearance/minimizeMeshClearance";
export type { IMeshGapSurface } from "../internal/mesh-separation/IMeshGapSurface";
export type { IMeshGapWitness } from "../internal/mesh-separation/IMeshGapWitness";
export type { IPointMeshGapProbe } from "../internal/mesh-separation/IPointMeshGapProbe";
export { createPointMeshGapProbe } from "../internal/mesh-separation/createPointMeshGapProbe";
export { locateMeshGap } from "../internal/mesh-separation/locateMeshGap";
export { locatePointMeshGap } from "../internal/mesh-separation/locatePointMeshGap";
export { measureTrianglePairGap } from "../internal/mesh-separation/measureTrianglePairGap";
export { prepareMeshGapSurface } from "../internal/mesh-separation/prepareMeshGapSurface";
export { triangleDistance2 } from "../internal/mesh-separation/triangleDistance2";
