import { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Compose a mesh from edited members, prepared arrays and the members it had. A prepared
 * array is used as it is, never through the accessor that would box it.
 *
 * @todo Waits for the prepared meshes of the human and render packages to hold their typed
 *   arrays in the streams of `IAutoMovieMesh`, which admit them. They still travel beside the
 *   mesh under a hidden property that `readPreparedMeshBuffers` reads. Then `buffers` goes.
 */
export function detachShapeMesh(
  mesh: IAutoMovieMesh,
  buffers:
    | AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers
    | undefined,
  edited: Partial<IAutoMovieMesh> = {},
): IAutoMovieMesh {
  if (!buffers)
    return Object.keys(edited).length ? { ...mesh, ...edited } : mesh;
  const { MESH_MEMBERS, MESH_STREAM_NAMES } = AutoMovieGeometryRenderInventoryOperations;
  const result: Partial<IAutoMovieMesh> = {};
  for (const name of Object.keys(MESH_MEMBERS) as (keyof IAutoMovieMesh)[])
    if (edited[name] === undefined && MESH_MEMBERS[name] === "structure")
      keep(name, mesh[name]);
  for (const name of MESH_STREAM_NAMES)
    if (edited[name] === undefined) keep(name, buffers[name] ?? mesh[name]);
  return { ...result, ...edited } as IAutoMovieMesh;

  function keep<K extends keyof IAutoMovieMesh>(
    name: K,
    value: IAutoMovieMesh[K] | undefined,
  ): void {
    if (value !== undefined) result[name] = value;
  }
}
