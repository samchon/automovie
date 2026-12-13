import type { IAutoMovieMeshSkin } from "@automovie/interface";

import type { IInfluence } from "./IInfluence";

export function prepareInfluences(
  skin: IAutoMovieMeshSkin,
): readonly (readonly IInfluence[])[] {
  const stride: number = skin.influences ?? 4;
  const vertices: IInfluence[][] = [];
  for (
    let vertex: number = 0;
    vertex * stride < skin.boneIndices.length;
    ++vertex
  ) {
    const influences: IInfluence[] = [];
    for (let k: number = 0; k < stride; ++k)
      influences.push({
        joint: skin.boneIndices[vertex * stride + k]!,
        weight: skin.weights[vertex * stride + k]!,
      });
    vertices.push(influences);
  }
  return vertices;
}
