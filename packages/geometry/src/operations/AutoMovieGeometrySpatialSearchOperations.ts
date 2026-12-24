import type { IRayHierarchy as internalIRayHierarchy } from "../internal/spatial-search/IRayHierarchy";
import { buildRayHierarchy as internalBuildRayHierarchy } from "../internal/spatial-search/buildRayHierarchy";
import { partitionMeshOrdinals as internalPartitionMeshOrdinals } from "../internal/spatial-search/partitionMeshOrdinals";

/** Shared spatial search operations. */
export namespace AutoMovieGeometrySpatialSearchOperations {
  export const buildRayHierarchy = internalBuildRayHierarchy;
  export type IRayHierarchy = internalIRayHierarchy;
  export const partitionMeshOrdinals = internalPartitionMeshOrdinals;
}
