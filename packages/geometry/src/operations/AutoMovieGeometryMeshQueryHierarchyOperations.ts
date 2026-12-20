import { boundMeshQueryPoint as internalBoundMeshQueryPoint } from "../internal/mesh-query-hierarchy/boundMeshQueryPoint";
import { buildMeshQueryHierarchy as internalBuildMeshQueryHierarchy } from "../internal/mesh-query-hierarchy/buildMeshQueryHierarchy";
import { collectSpatialQueryCandidates as internalCollectSpatialQueryCandidates } from "../internal/mesh-query-hierarchy/collectSpatialQueryCandidates";
import { refitMeshQueryHierarchy as internalRefitMeshQueryHierarchy } from "../internal/mesh-query-hierarchy/refitMeshQueryHierarchy";

/** Shared mesh query hierarchy operations. */
export namespace AutoMovieGeometryMeshQueryHierarchyOperations {
  export const buildMeshQueryHierarchy = internalBuildMeshQueryHierarchy;
  export const collectSpatialQueryCandidates = internalCollectSpatialQueryCandidates;
  export const refitMeshQueryHierarchy = internalRefitMeshQueryHierarchy;
  export const boundMeshQueryPoint = internalBoundMeshQueryPoint;
}
