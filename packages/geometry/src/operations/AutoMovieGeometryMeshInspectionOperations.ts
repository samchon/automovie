import { measureMeshDefects as internalMeasureMeshDefects } from "../internal/mesh-inspection/measureMeshDefects";
import { createMeshWindingQuery as internalCreateMeshWindingQuery } from "../internal/mesh-winding/createMeshWindingQuery";
import { subjectBoxesOverlap as internalSubjectBoxesOverlap } from "../internal/mesh-measures/subjectBoxesOverlap";
import { measureFeatureEdges as internalMeasureFeatureEdges } from "../internal/feature-edges/measureFeatureEdges";
import { inspectMeshTopology as internalInspectMeshTopology } from "../internal/mesh-inspection/inspectMeshTopology";
import { measureMeshPieces as internalMeasureMeshPieces } from "../internal/mesh-inspection/measureMeshPieces";
import { weldedDegenerateTriangles as internalWeldedDegenerateTriangles } from "../internal/mesh-inspection/weldedDegenerateTriangles";

/** Shared mesh inspection operations. */
export namespace AutoMovieGeometryMeshInspectionOperations {
  export const inspectMeshTopology = internalInspectMeshTopology;
  export const measureMeshPieces = internalMeasureMeshPieces;
  export const weldedDegenerateTriangles = internalWeldedDegenerateTriangles;
  export const measureFeatureEdges = internalMeasureFeatureEdges;
  export const subjectBoxesOverlap = internalSubjectBoxesOverlap;
  export const createMeshWindingQuery = internalCreateMeshWindingQuery;
  export const measureMeshDefects = internalMeasureMeshDefects;
}
