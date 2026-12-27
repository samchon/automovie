/**
 * Shared mesh topology operations.
 *
 * @module
 */
export { admitTriangleIndicesOf } from "../internal/mesh-topology/admitTriangleIndicesOf";
export { countPhysicalSources } from "../internal/mesh-topology/physicalMeshPartition/countPhysicalSources";
export type { IPhysicalSources } from "../internal/mesh-topology/physicalMeshPartition/IPhysicalSources";
export { preparePhysicalSources } from "../internal/mesh-topology/physicalMeshPartition/preparePhysicalSources";
export { triangleIndicesFailure } from "../internal/mesh-topology/triangleIndicesFailure";
export { triangleIndicesOf } from "../internal/mesh-topology/triangleIndicesOf";
export { selectTriangleRegion } from "../internal/triangle-regions/selectTriangleRegion";
