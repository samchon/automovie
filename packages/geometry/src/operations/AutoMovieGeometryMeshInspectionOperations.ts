/**
 * Shared mesh inspection operations.
 *
 * @module
 */
export { featureEdgeDistance } from "../internal/feature-edges/featureEdgeDistance";
export { measureFeatureEdges } from "../internal/feature-edges/measureFeatureEdges";
export { prepareFeatureEdgeDistance } from "../internal/feature-edges/prepareFeatureEdgeDistance";
export { prepareSegmentTriangleDistance } from "../internal/feature-edges/prepareSegmentTriangleDistance";
export type { IMeshChartAssignment } from "../internal/mesh-inspection/IMeshChartAssignment";
export type { IMeshChartOverlap } from "../internal/mesh-inspection/IMeshChartOverlap";
export type { IMeshChartPartitionResult } from "../internal/mesh-inspection/IMeshChartPartitionResult";
export { countMeshComponents } from "../internal/mesh-inspection/countMeshComponents";
export { inspectMeshTopology } from "../internal/mesh-inspection/inspectMeshTopology";
export { measureMeshDefects } from "../internal/mesh-inspection/measureMeshDefects";
export { measureMeshPieces } from "../internal/mesh-inspection/measureMeshPieces";
export { validateMeshChartPartition } from "../internal/mesh-inspection/validateMeshChartPartition";
export { weldedDegenerateTriangles } from "../internal/mesh-inspection/weldedDegenerateTriangles";
export { subjectBoxesOverlap } from "../internal/mesh-measures/subjectBoxesOverlap";
export type { INearestSurfaceLimits } from "../internal/mesh-nearest/INearestSurfaceLimits";
export type { INearestSurfacePoint } from "../internal/mesh-nearest/INearestSurfacePoint";
export { prepareNearestSurfacePoint } from "../internal/mesh-nearest/prepareNearestSurfacePoint";
export type { IAngleWeightedVertexNormalsInput } from "../internal/mesh-normals/IAngleWeightedVertexNormalsInput";
export type { IAngleWeightedVertexNormalsResult } from "../internal/mesh-normals/IAngleWeightedVertexNormalsResult";
export { computeAngleWeightedVertexNormals } from "../internal/mesh-normals/computeAngleWeightedVertexNormals";
export { createSignedMeshQuery } from "../internal/mesh-signed-query/createSignedMeshQuery";
export { meshWeldDistance } from "../internal/mesh-topology/meshWeldDistance";
export { createMeshWindingQuery } from "../internal/mesh-winding/createMeshWindingQuery";
export { meshSurfaceRounding } from "../internal/mesh-winding/meshSurfaceRounding";
export { onTriangle } from "../internal/mesh-winding/onTriangle";
