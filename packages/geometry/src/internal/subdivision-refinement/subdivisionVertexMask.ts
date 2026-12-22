import type { IAutoMovieSubdivisionVertexMask } from "@automovie/interface";

import { decaySubdivisionSharpness } from "./decaySubdivisionSharpness";
import { rank } from "./rank";
import { ruleMask } from "./ruleMask";

export function subdivisionVertexMask(
  sharpness: readonly number[],
  faceCount: number,
): IAutoMovieSubdivisionVertexMask {
  const n: number = sharpness.length;
  let sharpParent: number = 0;
  let sharpChild: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const s: number = sharpness[i]!;
    if (s > 0) {
      ++sharpParent;
      if (decaySubdivisionSharpness(s) > 0) ++sharpChild;
    }
  }
  const parentMask: IAutoMovieSubdivisionVertexMask = ruleMask(
    sharpness,
    faceCount,
    sharpParent,
  );
  if (rank(sharpParent) === rank(sharpChild)) return parentMask;
  const child: number[] = new Array<number>(n);
  let sum: number = 0;
  let count: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const s: number = sharpness[i]!;
    const decayed: number = decaySubdivisionSharpness(s);
    child[i] = decayed;
    if (s > 0 && decayed === 0) {
      sum += s;
      ++count;
    }
  }
  const weight: number = Math.min(1, sum / count);
  const remainder: number = 1 - weight;
  const childMask: IAutoMovieSubdivisionVertexMask = ruleMask(
    child,
    faceCount,
    sharpChild,
  );
  const edges: number[] = new Array<number>(n);
  for (let i: number = 0; i < n; ++i)
    edges[i] = weight * parentMask.edges[i]! + remainder * childMask.edges[i]!;
  const faces: number[] = new Array<number>(faceCount);
  for (let i: number = 0; i < faceCount; ++i)
    faces[i] = weight * parentMask.faces[i]! + remainder * childMask.faces[i]!;
  return {
    vertex: weight * parentMask.vertex + remainder * childMask.vertex,
    edges,
    faces,
  };
}
