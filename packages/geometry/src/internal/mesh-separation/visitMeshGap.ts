import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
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
 *
 * @param boxes Squared distance between the boxes of both nodes, which the visit of their parent
 *   already measured to order its children.
 */
export function visitMeshGap(
  first: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  second: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  best: IMeshGapBest,
  scratch: Float64Array = new Float64Array(3),
  boxes?: number,
): void {
  const { margins } = best;
  if (margins ? past(first, second, margins.maximum, margins.gap) :
    best.distance2 === 0 || (boxes ?? boxDistance2(first, second)) >= best.distance2)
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
        if (margins) {
          const offset: number = (margins.first?.[here.ordinal] ??
            0) +
            (margins.second?.[there.ordinal] ??
            0);
          if (past(here, there, offset, margins.gap)) continue;
          const d2: number = triangleDistance2(
            here.corners,
            there.corners,
            scratch,
          );
          const gap: number = Math.sqrt(d2) - offset;
          if (gap < margins.gap || (gap === margins.gap && (
            !best.first || here.ordinal < best.first.ordinal ||
            (here.ordinal === best.first.ordinal &&
              there.ordinal < best.second!.ordinal)
          ))) {
            margins.gap = gap;
            best.distance2 = d2;
            best.first = here;
            best.second = there;
          }
        } else if (boxDistance2(here, there) < best.distance2) {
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
      visitMeshGap(first.left, second, best, scratch, left);
      visitMeshGap(first.right, second, best, scratch, right);
    } else {
      visitMeshGap(first.right, second, best, scratch, right);
      visitMeshGap(first.left, second, best, scratch, left);
    }
    return;
  }
  if (second.type === "branch") {
    const left: number = boxDistance2(first, second.left);
    const right: number = boxDistance2(first, second.right);
    if (left <= right) {
      visitMeshGap(first, second.left, best, scratch, left);
      visitMeshGap(first, second.right, best, scratch, right);
    } else {
      visitMeshGap(first, second.right, best, scratch, right);
      visitMeshGap(first, second.left, best, scratch, left);
    }
  }
}

/** A separating axis suffices. Round the box gap down and both additions up. */
function past(
  a: Pick<IMeshGapTriangle, "low" | "high">,
  b: Pick<IMeshGapTriangle, "low" | "high">,
  offset: number,
  gap: number,
): boolean {
  if (!(Math.abs(gap) < Number.MAX_VALUE &&
    offset < Number.MAX_VALUE))
    return false;
  const reach: number = gap + adjacentFloat64(offset, true);
  if (!(Math.abs(reach) < Number.MAX_VALUE)) return false;
  const bound: number = adjacentFloat64(reach, true);
  for (let i: number = 0; i < 3; ++i) {
    const separation: number = Math.max(
      a.low[i]! - b.high[i]!,
      b.low[i]! - a.high[i]!,
    );
    if (
      separation > 0 &&
      (separation === Infinity ||
      adjacentFloat64(separation, false) > bound)
    )
      return true;
  }
  return false;
}
