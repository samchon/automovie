import type { IAutoMovieMesh } from "@automovie/interface";

import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { PREPARED_MESH_BUFFERS } from "./PREPARED_MESH_BUFFERS";

/**
 * Read the non-enumerable typed base attribute buffers attached to a mesh, if
 * any remain unmaterialized.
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
