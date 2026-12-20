import { circleDirections as internalCircleDirections } from "../internal/primitive-meshing/circleDirections";
import { realizeGeometry as internalRealizeGeometry } from "../internal/primitive-meshing/realizeGeometry";
import { realizeGeometryResult as internalRealizeGeometryResult } from "../internal/primitive-meshing/realizeGeometryResult";
import { tessellate as internalTessellate } from "../internal/primitive-meshing/tessellate";
import { tessellateToMesh as internalTessellateToMesh } from "../internal/primitive-meshing/tessellateToMesh";

/** Shared primitive meshing operations. */
export namespace AutoMovieGeometryPrimitiveMeshingOperations {
  export const circleDirections = internalCircleDirections;
  export const realizeGeometry = internalRealizeGeometry;
  export const realizeGeometryResult = internalRealizeGeometryResult;
  export const tessellate = internalTessellate;
  export const tessellateToMesh = internalTessellateToMesh;
}
