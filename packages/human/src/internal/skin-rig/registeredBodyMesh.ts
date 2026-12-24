import type { IAutoMovieMesh, IAutoMovieMeshSkin } from "@automovie/interface";

import { attachPreparedMeshBuffers } from "./archive/attachPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";

export function registeredBodyMesh(
  mesh: IAutoMovieMesh,
  palette: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices">,
): IAutoMovieMesh {
  if (!mesh.skin) throw new Error("Missing registered body weights.");
  const result: IAutoMovieMesh = {
    ...viewPreparedMesh(mesh),
    skin: {
      ...mesh.skin,
      joints: palette.joints,
      boneIndices: palette.boneIndices,
    },
  };
  // Each set of boxing accessors owns its own slots over the shared buffers.
  attachPreparedMeshBuffers(result, { ...readPreparedMeshBuffers(mesh) });
  return result;
}
