import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * An empty index stream for several meshes one after another, typed where every
 * mesh that has indices holds them so.
 *
 * It takes 16 bits while no vertex has the number 65,535, which glTF and the
 * graphics interfaces reserve for restarting a primitive.
 */
export function allocateIndices(
  meshes: readonly IAutoMovieMesh[],
  vertices: number,
  length: number,
): number[] | Uint16Array | Uint32Array {
  let typed: boolean = false;
  for (const { indices } of meshes) {
    if (indices === null) continue;
    if (Array.isArray(indices)) return new Array<number>(length);
    typed = true;
  }
  if (!typed) return new Array<number>(length);
  return vertices <= 65_535 ? new Uint16Array(length) : new Uint32Array(length);
}
