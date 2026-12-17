import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IShapeBuffers } from "./IShapeBuffers";

/** Read prepared attributes through their views, never through boxing accessors. */
export function detachShapeMesh(
  mesh: IAutoMovieMesh,
  buffers: IShapeBuffers | undefined,
  positions?: number[],
  normals?: number[],
  targets: IAutoMovieMeshMorphTarget[] | undefined = mesh.targets,
): IAutoMovieMesh {
  if (!buffers)
    return positions && normals
      ? { ...mesh, positions, normals, ...(targets ? { targets } : {}) }
      : mesh;
  const colors: number[] | undefined = buffers.colors
    ? Array.from(buffers.colors)
    : mesh.colors;
  const reliefWeights: number[] | undefined = buffers.reliefWeights
    ? Array.from(buffers.reliefWeights)
    : mesh.reliefWeights;
  return {
    positions: positions ?? (buffers.positions ? Array.from(buffers.positions) : mesh.positions),
    normals: normals ?? (buffers.normals ? Array.from(buffers.normals) : mesh.normals),
    indices: buffers.indices ? Array.from(buffers.indices) : mesh.indices,
    uvs: buffers.uvs ? Array.from(buffers.uvs) : mesh.uvs,
    skin: mesh.skin,
    ...(colors ? { colors } : {}),
    ...(reliefWeights ? { reliefWeights } : {}),
    ...(mesh.physicalVertices ? { physicalVertices: mesh.physicalVertices } : {}),
    ...(mesh.partSkin ? { partSkin: mesh.partSkin } : {}),
    ...(targets ? { targets } : {}),
    ...(mesh.contact ? { contact: mesh.contact } : {}),
  };
}
