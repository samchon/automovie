import { circleDirections as internalCircleDirections } from "../internal/primitive-meshing/circleDirections";
import { deriveAreaWeightedNormals32 as internalDeriveAreaWeightedNormals32 } from "../internal/primitive-meshing/deriveAreaWeightedNormals32";
import { realizeGeometry as internalRealizeGeometry } from "../internal/primitive-meshing/realizeGeometry";
import { realizeGeometryResult as internalRealizeGeometryResult } from "../internal/primitive-meshing/realizeGeometryResult";
import { tessellate as internalTessellate } from "../internal/primitive-meshing/tessellate";
import { tessellateSpace as internalTessellateSpace } from "../internal/primitive-meshing/tessellateSpace";
import { tessellateSurface as internalTessellateSurface } from "../internal/primitive-meshing/tessellateSurface";
import { tessellateToMesh as internalTessellateToMesh } from "../internal/primitive-meshing/tessellateToMesh";
import { vertexNormals as internalVertexNormals } from "../internal/primitive-meshing/vertexNormals";

/** Shared primitive meshing operations. */
export namespace AutoMovieGeometryPrimitiveMeshingOperations {
  export const circleDirections = internalCircleDirections;
  /**
   * Derive area-weighted vertex normals using Three r187 float32 accumulation
   * order (indexed or unindexed) so Render in-place rest rewrites, fresh scene
   * preparation, and glTF export agree to 0 ULPs without Three BufferGeometry.
   */
  export const deriveAreaWeightedNormals32 = internalDeriveAreaWeightedNormals32;
  export const realizeGeometry = internalRealizeGeometry;
  export const realizeGeometryResult = internalRealizeGeometryResult;
  export const tessellate = internalTessellate;
  export const tessellateToMesh = internalTessellateToMesh;
  export const tessellateSpace = internalTessellateSpace;
  export const tessellateSurface = internalTessellateSurface;
  export const vertexNormals = internalVertexNormals;
}
