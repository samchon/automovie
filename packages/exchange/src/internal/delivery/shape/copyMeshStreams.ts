import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

/** Own the arrays of a borrowed surface. Structures that deform it are not taken over. */
export function copyMeshStreams(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const result: IAutoMovieMesh = {
    positions: [],
    normals: null,
    uvs: null,
    indices: null,
    skin: null,
  };
  for (const name of AutoMovieGeometryRenderInventoryOperations.MESH_STREAM_NAMES) {
    const values: number[] | null | undefined = mesh[name];
    if (values) result[name] = values.slice();
  }
  return result;
}
