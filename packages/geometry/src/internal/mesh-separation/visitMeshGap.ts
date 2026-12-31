import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { sqrtMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/sqrtMotionKeyFraction";
import { compareSeparationGaps } from "../shape-separation/compareSeparationGaps";
import { roundSeparationGrid } from "../shape-separation/roundSeparationGrid";
import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import { boxDistance } from "./boxDistance";
import { boxDistance2 } from "./boxDistance2";
import { boxSpan } from "./boxSpan";
import { exactMeshGap } from "./exactMeshGap";
import { prepareMeshGapFilter } from "./prepareMeshGapFilter";

/**
 * Walk two hierarchies together. A pair of nodes no nearer than the running
 * least distance is skipped; otherwise the node with more entries below it, a
 * branch before a leaf, is split and its children are visited nearest first,
 * and two leaves compare their triangles pair by pair, each pair first by its
 * boxes.
 *
 * @param scratch Reusable three-share workspace for rejecting distant pairs.
 * @param boxes Squared distance between the boxes of both nodes, which the visit of their parent
 *   already measured to order its children.
 */
export function visitMeshGap(
  first: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  second: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  best: IMeshGapBest,
  scratch?: Float64Array,
  boxes?: number,
): void {
  walk(first, second, best, prepareMeshGapFilter(scratch, best.witness), boxes);
  const winner = best.exact;
  if (!winner) return;
  if (best.witness) winner.writeFeature(best.witness);
  // Only the final winner needs a square root. During the walk the upper
  // bound must stay directed even when the true gap rounds to zero.
  const square = {
    numerator: winner.squared,
    denominator: winner.denominator * winner.denominator,
  };
  best.distance2 = roundMotionKeyFraction(square);
  if (!best.margins) best.distance = sqrtMotionKeyFraction(square, 0);
}

function walk(
  first: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  second: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  best: IMeshGapBest,
  pastPair: ReturnType<typeof prepareMeshGapFilter>,
  boxes?: number,
): void {
  const { margins, witness } = best;
  if (margins) {
    if (past(first, second, margins.maximum, margins.upper ?? margins.gap)) return;
  } else if (best.distance2 === 0) {
    return;
  } else if (best.distance2 < Infinity) {
    if ((boxes ?? boxDistance2(first, second)) >= best.distance2) return;
  }
  const firstLeaf: boolean = first.type === "leaf";
  const secondLeaf: boolean = second.type === "leaf";
  if (first.type === "leaf" && second.type === "leaf") {
    const firstTris: readonly IMeshGapTriangle[] = first.triangles;
    const secondTris: readonly IMeshGapTriangle[] = second.triangles;
    for (const here of firstTris)
      for (const there of secondTris) {
        const offsetA: number = margins?.first?.[here.ordinal] ?? 0;
        const offsetB: number = margins?.second?.[there.ordinal] ?? 0;
        if (margins) {
          if (past(here, there, offsetA + offsetB, margins.upper ?? margins.gap)) continue;
        } else if (boxDistance2(here, there) >= best.distance2) continue;

        // The squared incumbent is rounded upward for pruning only. Compare
        // original features before rounding either the distance or its offsets.
        const a: Float64Array = here.corners;
        const b: Float64Array = there.corners;
        if (best.exact && pastPair(a, b, best.distance2, margins?.upper, offsetA, offsetB))
          continue;
        const trial = exactMeshGap(a, b, offsetA, offsetB, witness !== undefined);
        if (best.exact) {
          const order: number = compareSeparationGaps(trial, best.exact);
          if (order > 0 || (order === 0 && (!margins ||
              here.ordinal > best.first!.ordinal ||
              (here.ordinal === best.first!.ordinal && there.ordinal >= best.second!.ordinal))))
            continue;
        }
        const square = { numerator: trial.squared, denominator: trial.denominator * trial.denominator };
        const upper: number = roundMotionKeyFraction(square, 1);
        if (!best.exact && !margins && upper > best.distance2) continue;
        best.exact = trial;
        best.first = here;
        best.second = there;
        best.distance2 = upper;
        if (margins) {
          const range = { near: 0, far: 0, distance: 0 };
          roundSeparationGrid({ ...trial, grid: [] }, range, Infinity);
          margins.gap = range.distance;
          margins.upper = range.far;
        } else if (trial.squared === 0n) return;
      }
    return;
  }
  const splitFirst: boolean =
    secondLeaf || (!firstLeaf && boxSpan(first) >= boxSpan(second));
  if (splitFirst && first.type === "branch") {
    const left: number = boxDistance2(first.left, second);
    const right: number = boxDistance2(first.right, second);
    const leftFirst: boolean =
      left === Number.MAX_VALUE && right === Number.MAX_VALUE
        ? boxDistance(first.left, second) <= boxDistance(first.right, second)
        : left <= right;
    if (leftFirst) {
      walk(first.left, second, best, pastPair, left);
      walk(first.right, second, best, pastPair, right);
    } else {
      walk(first.right, second, best, pastPair, right);
      walk(first.left, second, best, pastPair, left);
    }
    return;
  }
  if (second.type === "branch") {
    const left: number = boxDistance2(first, second.left);
    const right: number = boxDistance2(first, second.right);
    const leftFirst: boolean =
      left === Number.MAX_VALUE && right === Number.MAX_VALUE
        ? boxDistance(first, second.left) <= boxDistance(first, second.right)
        : left <= right;
    if (leftFirst) {
      walk(first, second.left, best, pastPair, left);
      walk(first, second.right, best, pastPair, right);
    } else {
      walk(first, second.right, best, pastPair, right);
      walk(first, second.left, best, pastPair, left);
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
