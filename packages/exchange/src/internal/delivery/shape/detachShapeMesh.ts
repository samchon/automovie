import type { AutoMovieGeometryRenderInventoryOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import { MESH_MEMBERS } from "./MESH_MEMBERS";
import { MESH_STREAM_NAMES } from "./MESH_STREAM_NAMES";

/**
 * Compose a mesh from edited members, prepared arrays and the members it had. A prepared
 * array is read through its view, never through the accessor that would box it.
 *
 * @todo Waits for the mesh functions of the geometry package to take and return typed
 *   arrays, which now travel beside `IAutoMovieMesh` under a hidden property that
 *   `readPreparedMeshBuffers` reads. Then `IAutoMovieMesh` admits them, `buffers` goes and
 *   the streams of the mesh are used as they are.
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
  const result: Partial<IAutoMovieMesh> = {};
  for (const name of Object.keys(MESH_MEMBERS) as (keyof IAutoMovieMesh)[])
    if (edited[name] === undefined && MESH_MEMBERS[name] === "structure")
      keep(name, mesh[name]);
  for (const name of MESH_STREAM_NAMES) {
    if (edited[name] !== undefined) continue;
    const view: ArrayLike<number> | undefined = buffers[name];
    keep(name, view ? Array.from(view) : mesh[name]);
  }
  return { ...result, ...edited } as IAutoMovieMesh;

  function keep<K extends keyof IAutoMovieMesh>(
    name: K,
    value: IAutoMovieMesh[K] | undefined,
  ): void {
    if (value !== undefined) result[name] = value;
  }
}
