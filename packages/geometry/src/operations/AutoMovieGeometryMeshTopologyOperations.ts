import { admitTriangleIndicesOf as internalAdmitTriangleIndicesOf } from "../internal/mesh-topology/admitTriangleIndicesOf";
import { triangleIndicesFailure as internalTriangleIndicesFailure } from "../internal/mesh-topology/triangleIndicesFailure";
import { triangleIndicesOf as internalTriangleIndicesOf } from "../internal/mesh-topology/triangleIndicesOf";

/** Shared mesh topology operations. */
export namespace AutoMovieGeometryMeshTopologyOperations {
  export const admitTriangleIndicesOf = internalAdmitTriangleIndicesOf;
  export const triangleIndicesFailure = internalTriangleIndicesFailure;
  export const triangleIndicesOf = internalTriangleIndicesOf;
}
