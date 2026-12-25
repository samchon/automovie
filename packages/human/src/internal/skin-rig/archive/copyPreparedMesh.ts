import type { IAutoMovieMesh } from "@automovie/interface";

/** Copy a mesh without its vertex colours. The copy shares every other array. */
export function copyPreparedMesh(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const { colors: _, ...rest }: IAutoMovieMesh = mesh;
  return rest;
}
