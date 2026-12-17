import type { IAutoMovieMesh } from "@automovie/interface";

import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { attachPreparedMeshBuffers } from "../skin-rig/archive/attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";

/**
 * Give a copy of a prepared mesh its own linear RGB vertex factors.
 *
 * Every other attribute is shared. A compact attribute keeps its typed buffer
 * in the copy, and reading it through one mesh never retires the other's.
 *
 * @param mesh Prepared mesh; only read.
 * @param colors Three factors per vertex, owned by the copy.
 */
export function colorHumanMesh(
  mesh: IAutoMovieMesh,
  colors: Float32Array,
): IAutoMovieMesh {
  const buffers: IPreparedMeshBuffers = readPreparedMeshBuffers(mesh) ?? {};
  const copy: IAutoMovieMesh = {
    // A compact attribute is attached below. Reading it here would box it.
    positions: buffers.positions === undefined ? mesh.positions : [],
    normals: buffers.normals === undefined ? mesh.normals : null,
    uvs: buffers.uvs === undefined ? mesh.uvs : null,
    indices: buffers.indices === undefined ? mesh.indices : null,
    skin: mesh.skin,
  };
  if (mesh.physicalVertices !== undefined)
    copy.physicalVertices = mesh.physicalVertices;
  if (buffers.reliefWeights === undefined && mesh.reliefWeights !== undefined)
    copy.reliefWeights = mesh.reliefWeights;
  if (mesh.partSkin !== undefined) copy.partSkin = mesh.partSkin;
  if (mesh.targets !== undefined) copy.targets = mesh.targets;
  if (mesh.contact !== undefined) copy.contact = mesh.contact;
  attachPreparedMeshBuffers(copy, { ...buffers, colors });
  return copy;
}
