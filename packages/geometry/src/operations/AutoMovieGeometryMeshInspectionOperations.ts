/**
 * Shared mesh inspection operations.
 *
 * @module
 */
export { featureEdgeDistance } from "../internal/feature-edges/featureEdgeDistance";
export { measureFeatureEdges } from "../internal/feature-edges/measureFeatureEdges";
export { prepareFeatureEdgeDistance } from "../internal/feature-edges/prepareFeatureEdgeDistance";
export { prepareSegmentTriangleDistance } from "../internal/feature-edges/prepareSegmentTriangleDistance";
export { readSegmentPiercing } from "../internal/mesh-crossing/readSegmentPiercing";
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
export type { IChartPoint } from "../internal/mesh-nearest/IChartPoint";
export type { INearestSurfaceLimits } from "../internal/mesh-nearest/INearestSurfaceLimits";
export type { INearestSurfacePoint } from "../internal/mesh-nearest/INearestSurfacePoint";
export { prepareLocateChartPoint } from "../internal/mesh-nearest/prepareLocateChartPoint";
export { prepareNearestSurfacePoint } from "../internal/mesh-nearest/prepareNearestSurfacePoint";
export type { IAngleWeightedVertexNormalsInput } from "../internal/mesh-normals/IAngleWeightedVertexNormalsInput";
export type { IAngleWeightedVertexNormalsResult } from "../internal/mesh-normals/IAngleWeightedVertexNormalsResult";
export type { IMorphTargetPose } from "../internal/mesh-normals/IMorphTargetPose";
export type { IMorphTargetShape } from "../internal/mesh-normals/IMorphTargetShape";
export { computeAngleWeightedVertexNormals } from "../internal/mesh-normals/computeAngleWeightedVertexNormals";
export { prepareMorphTargetShape } from "../internal/mesh-normals/prepareMorphTargetShape";
export { SignedMeshFeatureError } from "../internal/mesh-signed-query/SignedMeshFeatureError";
export { createSignedMeshQuery } from "../internal/mesh-signed-query/createSignedMeshQuery";
export type { IMeshRegionContact } from "../internal/mesh-region-contact/IMeshRegionContact";
export type { IMeshRegionSurface } from "../internal/mesh-region-contact/IMeshRegionSurface";
export type { IRegionContactDepth } from "../internal/mesh-region-contact/IRegionContactDepth";
export type { IRegionContactFaceEvidence } from "../internal/mesh-region-contact/IRegionContactFaceEvidence";
export type { IRegionContactMeasurement } from "../internal/mesh-region-contact/IRegionContactMeasurement";
export type { IRegionContactPair } from "../internal/mesh-region-contact/IRegionContactPair";
export type { IRegionContactPocket } from "../internal/mesh-region-contact/IRegionContactPocket";
export type { IRegionContactWitness } from "../internal/mesh-region-contact/IRegionContactWitness";
export { prepareMeshRegionContact } from "../internal/mesh-region-contact/prepareMeshRegionContact";
export type { ICompactMeshVertices } from "../internal/mesh-topology/ICompactMeshVertices";
export { compactMeshVertices } from "../internal/mesh-topology/compactMeshVertices";
export { meshWeldDistance } from "../internal/mesh-topology/meshWeldDistance";
export { spreadMeshVertices } from "../internal/mesh-topology/spreadMeshVertices";
export { createMeshWindingQuery } from "../internal/mesh-winding/createMeshWindingQuery";
export { meshSurfaceRounding } from "../internal/mesh-winding/meshSurfaceRounding";
export { onTriangle } from "../internal/mesh-winding/onTriangle";
