import type { IMeshChartAssignment as internalIMeshChartAssignment } from "../internal/mesh-inspection/IMeshChartAssignment";
import type { IMeshChartOverlap as internalIMeshChartOverlap } from "../internal/mesh-inspection/IMeshChartOverlap";
import type { IMeshChartPartitionResult as internalIMeshChartPartitionResult } from "../internal/mesh-inspection/IMeshChartPartitionResult";
import { validateMeshChartPartition as internalValidateMeshChartPartition } from "../internal/mesh-inspection/validateMeshChartPartition";
import type { IAngleWeightedVertexNormalsInput as internalIAngleWeightedVertexNormalsInput } from "../internal/mesh-normals/IAngleWeightedVertexNormalsInput";
import type { IAngleWeightedVertexNormalsResult as internalIAngleWeightedVertexNormalsResult } from "../internal/mesh-normals/IAngleWeightedVertexNormalsResult";
import { computeAngleWeightedVertexNormals as internalComputeAngleWeightedVertexNormals } from "../internal/mesh-normals/computeAngleWeightedVertexNormals";
import { prepareSegmentTriangleDistance as internalSegmentTriangleDistance } from "../internal/feature-edges/prepareSegmentTriangleDistance";
import { countMeshComponents as internalCountMeshComponents } from "../internal/mesh-inspection/countMeshComponents";
import { featureEdgeDistance as internalFeatureEdgeDistance } from "../internal/feature-edges/featureEdgeDistance";
import { prepareFeatureEdgeDistance as internalPrepareFeatureEdgeDistance } from "../internal/feature-edges/prepareFeatureEdgeDistance";
import { measureMeshDefects as internalMeasureMeshDefects } from "../internal/mesh-inspection/measureMeshDefects";
import { createSignedMeshQuery as internalCreateSignedMeshQuery } from "../internal/mesh-signed-query/createSignedMeshQuery";
import { createMeshWindingQuery as internalCreateMeshWindingQuery } from "../internal/mesh-winding/createMeshWindingQuery";
import { meshSurfaceRounding as internalMeshSurfaceRounding } from "../internal/mesh-winding/meshSurfaceRounding";
import { onTriangle as internalOnTriangle } from "../internal/mesh-winding/onTriangle";
import { subjectBoxesOverlap as internalSubjectBoxesOverlap } from "../internal/mesh-measures/subjectBoxesOverlap";
import { measureFeatureEdges as internalMeasureFeatureEdges } from "../internal/feature-edges/measureFeatureEdges";
import { inspectMeshTopology as internalInspectMeshTopology } from "../internal/mesh-inspection/inspectMeshTopology";
import { meshWeldDistance as internalMeshWeldDistance } from "../internal/mesh-topology/meshWeldDistance";
import { measureMeshPieces as internalMeasureMeshPieces } from "../internal/mesh-inspection/measureMeshPieces";
import { weldedDegenerateTriangles as internalWeldedDegenerateTriangles } from "../internal/mesh-inspection/weldedDegenerateTriangles";

/** Shared mesh inspection operations. */
export namespace AutoMovieGeometryMeshInspectionOperations {
  export type IMeshChartAssignment = internalIMeshChartAssignment;
  export type IMeshChartOverlap = internalIMeshChartOverlap;
  export type IMeshChartPartitionResult = internalIMeshChartPartitionResult;
  /**
   * Verify that face-chart assignments form an exact disjoint, exhaustive
   * partition of `[0, faceCount - 1]`.
   *
   * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
   * `gnm/shape/gnm_udim.py:87-127`.
   */
  export const validateMeshChartPartition = internalValidateMeshChartPartition;
  export type IAngleWeightedVertexNormalsInput = internalIAngleWeightedVertexNormalsInput;
  export type IAngleWeightedVertexNormalsResult = internalIAngleWeightedVertexNormalsResult;
  /** Compute chord-arcsin angle-weighted unit vertex normals on triangle meshes. */
  export const computeAngleWeightedVertexNormals = internalComputeAngleWeightedVertexNormals;
  export const prepareSegmentTriangleDistance = internalSegmentTriangleDistance;
  export const inspectMeshTopology = internalInspectMeshTopology;
  export const measureMeshPieces = internalMeasureMeshPieces;
  /** Distance within which mesh topology takes two of these positions for one point. */
  export const meshWeldDistance = internalMeshWeldDistance;
  export const weldedDegenerateTriangles = internalWeldedDegenerateTriangles;
  export const measureFeatureEdges = internalMeasureFeatureEdges;
  export const subjectBoxesOverlap = internalSubjectBoxesOverlap;
  export const createMeshWindingQuery = internalCreateMeshWindingQuery;
  /** Distance within which `createMeshWindingQuery` puts a point on the mesh. */
  export const meshSurfaceRounding = internalMeshSurfaceRounding;
  /** Whether a point lies on a triangle whose corners are seen from it. */
  export const onTriangle = internalOnTriangle;
  /** Prepare one oriented surface for repeated signed nearest-point queries. */
  export const createSignedMeshQuery = internalCreateSignedMeshQuery;
  export const measureMeshDefects = internalMeasureMeshDefects;
  /**
   * Count components of used triangle vertices under their exact index
   * identity. Coincident positions with different indices stay separate. Unused
   * vertices contribute no component, and an empty triangle population returns
   * zero. Coordinates, winding, area and physical-source aliases do not change
   * this index graph. The result certifies no surface manifoldness or anatomy.
   *
   * @param mesh Borrowed indexed or consecutive-triangle mesh; positions supply
   *   only the vertex count.
   * @returns Components containing at least one triangle, including degenerate
   *   triangles.
   * @throws The canonical triangleIndicesOf refusal for malformed xyz/index
   *   cardinality or out-of-range indices; coordinate finiteness is not needed
   *   for this graph.
   */
  export const countMeshComponents = internalCountMeshComponents;

  /**
   * Read the convex and concave feature distances at a triangle point.
   *
   * Supply the bind-pose point and original triangle ordinal from a measured
   * feature table. Each sign returns its nearest listed segment distance,
   * capped at the table's reach. Missing signs return reach. A full
   * sixteen-edge row may exclude other nearby edges. An unknown triangle
   * ordinal raises an error.
   */
  export const featureEdgeDistance = internalFeatureEdgeDistance;

  /** Prepare the shared segment readers of a measured feature-edge table. */
  export const prepareFeatureEdgeDistance = internalPrepareFeatureEdgeDistance;
}
