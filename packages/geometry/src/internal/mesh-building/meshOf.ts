import type { IAutoMovieMesh } from "@automovie/interface";

import { normalsOf } from "./normalsOf";

export function meshOf(
  positions: number[],
  indices: number[],
  uvs: number[] | null = null,
  normalGroups: readonly (readonly number[])[] = [],
): IAutoMovieMesh {
  return {
    positions,
    normals: normalsOf(positions, indices, normalGroups),
    uvs,
    indices,
    skin: null,
  };
}
