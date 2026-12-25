import type { IAutoMovieMesh, IAutoMovieMeshSkin } from "@automovie/interface";


export function registeredBodyMesh(
  mesh: IAutoMovieMesh,
  palette: Pick<IAutoMovieMeshSkin, "joints" | "boneIndices">,
): IAutoMovieMesh {
  if (!mesh.skin) throw new Error("Missing registered body weights.");
  return {
    ...mesh,
    skin: {
      ...mesh.skin,
      joints: palette.joints,
      boneIndices: palette.boneIndices,
    },
  };
}
