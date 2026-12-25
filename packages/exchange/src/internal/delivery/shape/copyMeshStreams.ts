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
  for (
    const name of
    AutoMovieGeometryRenderInventoryOperations.MESH_STREAM_NAMES
  )
    own(name);
  if (mesh.moreUvs)
    result.moreUvs =
      mesh.moreUvs.map((
      set: number[] | Float32Array,
    ): number[] | Float32Array => set.slice());
  return result;

  function own<K extends AutoMovieGeometryRenderInventoryOperations.MeshStreamName>(
    name: K,
  ): void {
    const values: number[] | Float32Array | Uint16Array | Uint32Array | null | undefined = mesh[name];
    if (values) result[name] = values.slice() as IAutoMovieMesh[K];
  }
}
