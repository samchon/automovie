import { AutoMovieGeometryMeshSeparationOperations } from "@automovie/geometry";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import { boxDistance2 } from "./boxDistance2";
import { boxSpan } from "./boxSpan";

const triangleDistance2 = AutoMovieGeometryMeshSeparationOperations.triangleDistance2;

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
): void {
  if (best.distance2 === 0 || boxDistance2(first, second) >= best.distance2)
    return;
  const firstLeaf: boolean = first.type === "leaf";
  const secondLeaf: boolean = second.type === "leaf";
  if (first.type === "leaf" && second.type === "leaf") {
    for (const here of first.triangles)
      for (const there of second.triangles)
        if (boxDistance2(here, there) < best.distance2)
          best.distance2 = Math.min(
            best.distance2,
            triangleDistance2(here.corners, there.corners),
          );
    return;
  }
  const splitFirst: boolean =
    secondLeaf || (!firstLeaf && boxSpan(first) >= boxSpan(second));
  if (splitFirst && first.type === "branch") {
    const left: number = boxDistance2(first.left, second);
    const right: number = boxDistance2(first.right, second);
    if (left <= right) {
      visitMeshGap(first.left, second, best);
      visitMeshGap(first.right, second, best);
    } else {
      visitMeshGap(first.right, second, best);
      visitMeshGap(first.left, second, best);
    }
    return;
  }
  if (second.type === "branch") {
    const left: number = boxDistance2(first, second.left);
    const right: number = boxDistance2(first, second.right);
    if (left <= right) {
      visitMeshGap(first, second.left, best);
      visitMeshGap(first, second.right, best);
    } else {
      visitMeshGap(first, second.right, best);
      visitMeshGap(first, second.left, best);
    }
  }
}
