import type { IAutoMovieMesh } from "@automovie/interface";

/** A bare mesh over packed positions, its indices copied. */
export function mesh(
  positions: number[],
  indices: readonly number[],
): IAutoMovieMesh {
  return {
    positions,
    indices: [...indices],
    normals: null,
    uvs: null,
    skin: null,
  };
}
