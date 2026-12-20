import type { IAutoMovieSubdivisionVertexMask } from "@automovie/interface";

import { countSharp } from "./countSharp";
import { decaySubdivisionSharpness } from "./decaySubdivisionSharpness";
import { rank } from "./rank";
import { ruleMask } from "./ruleMask";

export function subdivisionVertexMask(
  sharpness: readonly number[],
  faceCount: number,
): IAutoMovieSubdivisionVertexMask {
  const child: number[] = sharpness.map(decaySubdivisionSharpness);
  const sharpParent: number = countSharp(sharpness);
  const parentMask: IAutoMovieSubdivisionVertexMask = ruleMask(
    sharpness,
    faceCount,
    sharpParent,
  );
  const sharpChild: number = countSharp(child);
  if (rank(sharpParent) === rank(sharpChild)) return parentMask;
  let sum: number = 0;
  let count: number = 0;
  sharpness.forEach((s: number, i: number): void => {
    if (s > 0 && child[i] === 0) {
      sum += s;
      ++count;
    }
  });
  const weight: number = Math.min(1, sum / count);
  const remainder: number = 1 - weight;
  const childMask: IAutoMovieSubdivisionVertexMask = ruleMask(
    child,
    faceCount,
    sharpChild,
  );
  return {
    vertex: weight * parentMask.vertex + remainder * childMask.vertex,
    edges: parentMask.edges.map(
      (w: number, i: number): number =>
        weight * w + remainder * childMask.edges[i]!,
    ),
    faces: parentMask.faces.map(
      (w: number, i: number): number =>
        weight * w + remainder * childMask.faces[i]!,
    ),
  };
}
