import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { upperSum } from "../shape-separation/upperSum";
import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Prove a same-sign cell has no opposite-side interior by interval bisection.
 *
 * Bisect the longest dimension of a box or the parameter of an edge. Twelve splits
 * allow four per cube axis or twelve on a line. Unresolved intervals after this
 * limit count as uncertainty even if the original corners all agree.
 *
 * A half lies in its box, so it asks only the elements that reach the box.
 *
 * @param node Every element that reaches the box or edge.
 * @param bounds Encloses the density of a node's elements on a box or its diagonal and adds each
 *   element that reaches it to `reached` in order.
 * @param interval The density on this box, when `node` already holds nothing else.
 */
/**
 * Maximum interval evaluations permitted for a single cell or edge certificate.
 * Caps adversarial near-threshold cells at 256 evaluations instead of expanding
 * up to `2^13 - 1 = 8191` depth-12 sub-boxes; exhausting the budget returns
 * `false` (conservative uncertainty, never a false positive).
 */
const MAX_CERTIFY_EVALUATIONS: number = 256;

export function certifyMetaballCell(
  node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
  domain: "inside" | "outside" | "bridge",
  bounds: (
    node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    segment: boolean,
    reached?: IMetaballSupport[],
  ) => [number, number],
  depth: number = 0,
  interval?: [number, number],
): boolean {
  const inside: boolean = domain !== "outside";
  let remaining: number = MAX_CERTIFY_EVALUATIONS;

  function step(
    current: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
    boxLow: AutoMovieVector3Tuple,
    boxHigh: AutoMovieVector3Tuple,
    level: number,
    line: boolean,
    known?: [number, number],
  ): boolean {
    let range: [number, number];
    let reached: IMetaballSupport[] | undefined;
    if (known !== undefined) {
      range = known;
    } else {
      if (remaining <= 0) return false;
      --remaining;
      // Only halves ask the elements that are left, and the last box has none.
      reached = level === 12 ? undefined : [];
      range = bounds(current, boxLow, boxHigh, line, reached);
    }
    const [min, max]: [number, number] = range;
    if (inside ? min >= 1 : max <= 1) return true;
    if (level === 12 || (inside ? max < 1 : min > 1)) return false;
    const rest: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
      reached ? { type: "leaf", low: boxLow, high: boxHigh, triangles: reached } : current;
    if (line) {
      // Rounding three coordinates independently can leave the segment.
      // If the midpoint is inexact, cover both halves with overlapping boxes.
      const lower: AutoMovieVector3Tuple = [0, 0, 0];
      const upper: AutoMovieVector3Tuple = [0, 0, 0];
      let exact: boolean = true;
      for (let i: number = 0; i < 3; ++i) {
        const a: number = boxLow[i]!, b: number = boxHigh[i]!;
        const sum: number = a + b;
        // A sum outside binary64 requires halving its like-signed terms first.
        if (Math.abs(sum) === Infinity) {
          lower[i] = -upperSum(-a / 2, -b / 2);
          upper[i] = upperSum(a / 2, b / 2);
        } else if (sum / 2 + sum / 2 !== sum) {
          lower[i] = Math.max(a, adjacentFloat64(sum / 2, false));
          upper[i] = Math.min(b, adjacentFloat64(sum / 2, true));
        } else {
          lower[i] = Math.max(a, -upperSum(-a, -b) / 2);
          upper[i] = Math.min(b, upperSum(a, b) / 2);
        }
        if (lower[i] !== upper[i]) exact = false;
      }
      return (
        step(rest, boxLow, upper, level + 1, exact) &&
        step(rest, lower, boxHigh, level + 1, exact)
      );
    }
    let axis: number = 0;
    for (let i: number = 1; i < 3; ++i)
      if (boxHigh[i]! - boxLow[i]! > boxHigh[axis]! - boxLow[axis]!) axis = i;
    const left: AutoMovieVector3Tuple = [...boxHigh];
    const right: AutoMovieVector3Tuple = [...boxLow];
    const middle: number = boxLow[axis]! + (boxHigh[axis]! - boxLow[axis]!) / 2;
    left[axis] = middle;
    right[axis] = middle;
    return (
      step(rest, boxLow, left, level + 1, false) &&
      step(rest, right, boxHigh, level + 1, false)
    );
  }

  return step(node, low, high, depth, domain === "bridge", interval);
}
