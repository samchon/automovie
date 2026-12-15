import type { IAutoMovieMesh } from "@automovie/interface";

import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";

/**
 * Expose a prepared mesh's non-enumerable typed attribute buffers without
 * firing lazy boxing getters, while delegating mutable fields live to `mesh`.
 *
 * Returns `mesh` directly when no private prepared buffers are attached.
 */
export function viewPreparedMesh(mesh: IAutoMovieMesh): IAutoMovieMesh {
  if (readPreparedMeshBuffers(mesh) === undefined) return mesh;
  const view: IAutoMovieMesh = {
    get positions(): number[] {
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(mesh);
      return (buffers?.positions ?? mesh.positions) as unknown as number[];
    },
    get normals(): number[] | null {
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(mesh);
      return (
        buffers?.normals !== undefined ? buffers.normals : mesh.normals
      ) as unknown as number[] | null;
    },
    get uvs(): number[] | null {
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(mesh);
      return (
        buffers?.uvs !== undefined ? buffers.uvs : mesh.uvs
      ) as unknown as number[] | null;
    },
    get colors(): number[] | undefined {
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(mesh);
      return (
        buffers?.colors !== undefined ? buffers.colors : mesh.colors
      ) as unknown as number[] | undefined;
    },
    get reliefWeights(): number[] | undefined {
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(mesh);
      return (
        buffers?.reliefWeights !== undefined
          ? buffers.reliefWeights
          : mesh.reliefWeights
      ) as unknown as number[] | undefined;
    },
    get indices(): number[] | null {
      const buffers: IPreparedMeshBuffers | undefined =
        readPreparedMeshBuffers(mesh);
      return (
        buffers?.indices !== undefined ? buffers.indices : mesh.indices
      ) as unknown as number[] | null;
    },
    get physicalVertices(): IAutoMovieMesh["physicalVertices"] {
      return mesh.physicalVertices;
    },
    get skin(): IAutoMovieMesh["skin"] {
      return mesh.skin;
    },
    get partSkin(): IAutoMovieMesh["partSkin"] {
      return mesh.partSkin;
    },
    get targets(): IAutoMovieMesh["targets"] {
      return mesh.targets;
    },
    get contact(): IAutoMovieMesh["contact"] {
      return mesh.contact;
    },
  };
  return view;
}
