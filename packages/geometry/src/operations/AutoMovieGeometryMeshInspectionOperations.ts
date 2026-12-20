import { inspectMeshTopology as internalInspectMeshTopology } from "../internal/mesh-inspection/inspectMeshTopology";
import { measureMeshPieces as internalMeasureMeshPieces } from "../internal/mesh-inspection/measureMeshPieces";
import { weldedDegenerateTriangles as internalWeldedDegenerateTriangles } from "../internal/mesh-inspection/weldedDegenerateTriangles";

/** Shared mesh inspection operations. */
export namespace AutoMovieGeometryMeshInspectionOperations {
  export const inspectMeshTopology = internalInspectMeshTopology;
  export const measureMeshPieces = internalMeasureMeshPieces;
  export const weldedDegenerateTriangles = internalWeldedDegenerateTriangles;
}
