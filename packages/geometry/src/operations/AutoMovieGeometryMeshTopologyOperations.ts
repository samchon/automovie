import { admitTriangleIndicesOf as internalAdmitTriangleIndicesOf } from "../internal/mesh-topology/admitTriangleIndicesOf";
import { triangleIndicesFailure as internalTriangleIndicesFailure } from "../internal/mesh-topology/triangleIndicesFailure";
import { triangleIndicesOf as internalTriangleIndicesOf } from "../internal/mesh-topology/triangleIndicesOf";
import { selectTriangleRegion as internalSelectTriangleRegion } from "../internal/triangle-regions/selectTriangleRegion";

/** Shared mesh topology operations. */
export namespace AutoMovieGeometryMeshTopologyOperations {
  /** Select original triangle ordinals on the oriented side of a closed boundary. */
  export const selectTriangleRegion = internalSelectTriangleRegion;
  export const admitTriangleIndicesOf = internalAdmitTriangleIndicesOf;
  export const triangleIndicesFailure = internalTriangleIndicesFailure;
  export const triangleIndicesOf = internalTriangleIndicesOf;
}
