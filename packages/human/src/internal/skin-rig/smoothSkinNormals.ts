import { AutoMovieGeometryPrimitiveMeshingOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Normals of a drawn mesh. A vertex that bounds no area faces up, since a normal needs a length. */
export function smoothSkinNormals(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): number[] {
  return AutoMovieGeometryPrimitiveMeshingOperations.vertexNormals(
    positions,
    indices,
    UP,
  );
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
