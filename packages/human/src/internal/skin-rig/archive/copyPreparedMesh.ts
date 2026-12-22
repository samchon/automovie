import type { IAutoMovieMesh } from "@automovie/interface";

import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";

/**
 * Copy a prepared mesh without its vertex colours.
 *
 * Its typed arrays move over unread, and the prepared mesh keeps its own.
 */
export function copyPreparedMesh(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    mesh,
  );
  const out: IAutoMovieMesh = {
    positions: buffers?.positions === undefined ? mesh.positions : [],
    normals: buffers?.normals === undefined ? mesh.normals : null,
    uvs: buffers?.uvs === undefined ? mesh.uvs : null,
    indices: buffers?.indices === undefined ? mesh.indices : null,
    skin: mesh.skin,
    ...(mesh.physicalVertices === undefined ? {} : { physicalVertices: mesh.physicalVertices }),
    ...(mesh.targets === undefined ? {} : { targets: mesh.targets }),
    ...(mesh.contact === undefined ? {} : { contact: mesh.contact }),
  };
  if (buffers !== undefined) {
    const { colors: _, ...rest }: IPreparedMeshBuffers = buffers;
    attachPreparedMeshBuffers(out, rest);
  }
  return out;
}
