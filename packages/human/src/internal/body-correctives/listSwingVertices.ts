import type { IAutoMovieMeshSkin } from "@automovie/interface";

/**
 * Bound the support of a hold and the fold corrections that follow it.
 * A hold requires a blend. A fold may also move a rigidly bound vertex.
 */
export function listSwingVertices(
  { influences: stride = 4, weights }: IAutoMovieMeshSkin,
  folds: ArrayLike<number>,
): Int32Array {
  const count: number = weights.length / stride;
  const folded: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < folds.length; ++i) folded[folds[i]!] = 1;
  const vertices: number[] = [];
  for (let v: number = 0; v < count; ++v) {
    if (folded[v]) {
      vertices.push(v);
      continue;
    }
    let bound: boolean = false;
    for (let k: number = v * stride; k < (v + 1) * stride; ++k) {
      if (weights[k]! <= 0) continue;
      if (bound) {
        vertices.push(v);
        break;
      }
      bound = true;
    }
  }
  return Int32Array.from(vertices);
}
