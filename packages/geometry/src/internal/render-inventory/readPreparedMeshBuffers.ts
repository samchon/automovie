import type { IAutoMovieMesh } from "@automovie/interface";

import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";

const PREPARED_MESH_BUFFERS: symbol = Symbol.for(
  "automovie.preparedMeshBuffers",
);

/**
 * Read the non-enumerable typed base attribute buffers attached to a decoded
 * or split mesh, if any remain unmaterialized (#5148).
 */
export function readPreparedMeshBuffers(
  mesh: IAutoMovieMesh,
): IPreparedMeshBuffers | undefined {
  return (
    mesh as IAutoMovieMesh & {
      [PREPARED_MESH_BUFFERS]?: IPreparedMeshBuffers;
    }
  )[PREPARED_MESH_BUFFERS];
}
