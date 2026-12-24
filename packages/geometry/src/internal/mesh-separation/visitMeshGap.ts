import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import { boxDistance2 } from "./boxDistance2";
import { boxSpan } from "./boxSpan";
import { triangleDistance2 } from "./triangleDistance2";

/**
 * Walk two hierarchies together. A pair of nodes no nearer than the running
 * least distance is skipped; otherwise the node with more entries below it, a
 * branch before a leaf, is split and its children are visited nearest first,
 * and two leaves compare their triangles pair by pair, each pair first by its
 * boxes.
 */
export function visitMeshGap(
  first: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  second: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  best: IMeshGapBest,
  scratch: Float64Array = new Float64Array(3),
): void {
  if (best.distance2 === 0 || boxDistance2(first, second) >= best.distance2)
    return;
  const firstLeaf: boolean = first.type === "leaf";
  const secondLeaf: boolean = second.type === "leaf";
  if (first.type === "leaf" && second.type === "leaf") {
    const firstTris: readonly IMeshGapTriangle[] = first.triangles;
    const secondTris: readonly IMeshGapTriangle[] = second.triangles;
    for (let i: number = 0; i < firstTris.length; ++i) {
      const here: IMeshGapTriangle = firstTris[i]!;
      for (let j: number = 0; j < secondTris.length; ++j) {
        const there: IMeshGapTriangle = secondTris[j]!;
        if (boxDistance2(here, there) < best.distance2) {
          const d2: number = triangleDistance2(
            here.corners,
            there.corners,
            scratch,
          );
          if (d2 < best.distance2) {
            best.distance2 = d2;
            best.first = here;
            best.second = there;
            if (d2 === 0) return;
          }
        }
      }
    }
    return;
  }
  const splitFirst: boolean =
    secondLeaf || (!firstLeaf && boxSpan(first) >= boxSpan(second));
  if (splitFirst && first.type === "branch") {
    const left: number = boxDistance2(first.left, second);
    const right: number = boxDistance2(first.right, second);
    if (left <= right) {
      visitMeshGap(first.left, second, best, scratch);
      visitMeshGap(first.right, second, best, scratch);
    } else {
      visitMeshGap(first.right, second, best, scratch);
      visitMeshGap(first.left, second, best, scratch);
    }
    return;
  }
  if (second.type === "branch") {
    const left: number = boxDistance2(first, second.left);
    const right: number = boxDistance2(first, second.right);
    if (left <= right) {
      visitMeshGap(first, second.left, best, scratch);
      visitMeshGap(first, second.right, best, scratch);
    } else {
      visitMeshGap(first, second.right, best, scratch);
      visitMeshGap(first, second.left, best, scratch);
    }
  }
}
