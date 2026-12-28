import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import type { IMeshGapWitness } from "./IMeshGapWitness";
import { boxDistance } from "./boxDistance";
import { boxDistance2 } from "./boxDistance2";
import { boxSpan } from "./boxSpan";
import { measureTrianglePairGap } from "./measureTrianglePairGap";
import { pairGapScale } from "./pairGapScale";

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
  const { margins, witness } = best;
  if (margins) {
    if (past(first, second, margins.maximum, margins.gap)) return;
  } else if (best.distance2 === 0) {
    return;
  } else if (best.distance2 < Infinity) {
    if ((boxes ?? boxDistance2(first, second)) >= best.distance2) return;
  } else if (best.distance !== undefined) {
    if (boxDistance(first, second) >= best.distance) return;
  }
  const firstLeaf: boolean = first.type === "leaf";
  const secondLeaf: boolean = second.type === "leaf";
  if (first.type === "leaf" && second.type === "leaf") {
    const firstTris: readonly IMeshGapTriangle[] = first.triangles;
    const secondTris: readonly IMeshGapTriangle[] = second.triangles;
    let scaledA: Float64Array | undefined;
    let scaledB: Float64Array | undefined;
    const trial: IMeshGapWitness | undefined = witness
      ? { kind: 0, i: 0, j: 0, k: 0, l: 0, s0: 0, s1: 0, s2: 0 }
      : undefined;
    const copyWitness = (hc: Float64Array, tc: Float64Array): void => {
      if (witness === undefined || trial === undefined) return;
      witness.kind = trial.kind;
      witness.i = trial.i;
      witness.j = trial.j;
      witness.k = trial.k;
      witness.l = trial.l;
      witness.s0 = trial.s0;
      witness.s1 = trial.s1;
      witness.s2 = trial.s2;
      witness.firstCorners = hc;
      witness.secondCorners = tc;
    };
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
          const scale: number = pairGapScale(here, there);
          const hc: Float64Array = here.corners;
          const tc: Float64Array = there.corners;
          let d2: number;
          let dist: number;
          if (scale === 1) {
            d2 = measureTrianglePairGap(hc, tc, scratch, trial);
            dist = Math.sqrt(d2);
          } else {
            scaledA ??= new Float64Array(9);
            scaledB ??= new Float64Array(9);
            for (let k: number = 0; k < 9; ++k) {
              scaledA[k] = hc[k]! * scale;
              scaledB[k] = tc[k]! * scale;
            }
            dist =
              Math.sqrt(measureTrianglePairGap(scaledA, scaledB, scratch, trial)) /
              scale;
            d2 = dist * dist;
          }
          const gap: number = dist - offset;
          if (gap < margins.gap || (gap === margins.gap && (
            !best.first || here.ordinal < best.first.ordinal ||
            (here.ordinal === best.first.ordinal &&
              there.ordinal < best.second!.ordinal)
          ))) {
            margins.gap = gap;
            best.distance2 = d2;
            best.distance = d2 === Infinity ? dist : undefined;
            best.first = here;
            best.second = there;
            copyWitness(hc, tc);
          }
        } else if (best.distance2 < Infinity) {
          if (boxDistance2(here, there) < best.distance2) {
            const scale: number = pairGapScale(here, there);
            const hc: Float64Array = here.corners;
            const tc: Float64Array = there.corners;
            let d2: number;
            if (scale === 1) {
              d2 = measureTrianglePairGap(hc, tc, scratch, trial);
            } else {
              scaledA ??= new Float64Array(9);
              scaledB ??= new Float64Array(9);
              for (let k: number = 0; k < 9; ++k) {
                scaledA[k] = hc[k]! * scale;
                scaledB[k] = tc[k]! * scale;
              }
              const dist: number =
                Math.sqrt(
                  measureTrianglePairGap(scaledA, scaledB, scratch, trial),
                ) / scale;
              d2 = dist * dist;
            }
            if (d2 < best.distance2) {
              best.distance2 = d2;
              best.distance = undefined;
              best.first = here;
              best.second = there;
              copyWitness(hc, tc);
              if (d2 === 0) return;
            }
          }
        } else {
          if (best.distance !== undefined && boxDistance(here, there) >= best.distance)
            continue;
          const scale: number = pairGapScale(here, there);
          const hc: Float64Array = here.corners;
          const tc: Float64Array = there.corners;
          if (scale === 1) {
            const d2: number = measureTrianglePairGap(hc, tc, scratch, trial);
            best.distance2 = d2;
            best.distance = undefined;
            best.first = here;
            best.second = there;
            copyWitness(hc, tc);
            if (d2 === 0) return;
          } else {
            scaledA ??= new Float64Array(9);
            scaledB ??= new Float64Array(9);
            for (let k: number = 0; k < 9; ++k) {
              scaledA[k] = hc[k]! * scale;
              scaledB[k] = tc[k]! * scale;
            }
            const dist: number =
              Math.sqrt(
                measureTrianglePairGap(scaledA, scaledB, scratch, trial),
              ) / scale;
            const d2: number = dist * dist;
            if (d2 < Infinity) {
              best.distance2 = d2;
              best.distance = undefined;
              best.first = here;
              best.second = there;
              copyWitness(hc, tc);
              if (d2 === 0) return;
            } else if (best.distance === undefined || dist < best.distance) {
              best.distance = dist;
              best.first = here;
              best.second = there;
              copyWitness(hc, tc);
            }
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
    const leftFirst: boolean =
      left === Infinity && right === Infinity
        ? boxDistance(first.left, second) <= boxDistance(first.right, second)
        : left <= right;
    if (leftFirst) {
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
    const leftFirst: boolean =
      left === Infinity && right === Infinity
        ? boxDistance(first, second.left) <= boxDistance(first, second.right)
        : left <= right;
    if (leftFirst) {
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
  if (Math.abs(gap) < Number.MAX_VALUE && offset < Number.MAX_VALUE) {
    const reach: number = gap + adjacentFloat64(offset, true);
    if (Math.abs(reach) < Number.MAX_VALUE) {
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
    }
  }
  return false;
}
