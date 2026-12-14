import type { IAutoMovieMeshSkin } from "@automovie/interface";

import type { IInfluence } from "./IInfluence";

export function prepareInfluences(
  skin: IAutoMovieMeshSkin,
): readonly (readonly IInfluence[])[] {
  const vertices: IInfluence[][] = [];
  for (
    let vertex: number = 0;
    vertex * 4 < skin.boneIndices.length;
    ++vertex
  ) {
    const influences: IInfluence[] = [];
    for (let k: number = 0; k < 4; ++k)
      influences.push({
        joint: skin.boneIndices[vertex * 4 + k]!,
        weight: skin.weights[vertex * 4 + k]!,
      });
    vertices.push(influences);
  }
  return vertices;
}
