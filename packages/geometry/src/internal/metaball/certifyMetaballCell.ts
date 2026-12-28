import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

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
      range = bounds(current, boxLow, boxHigh, domain === "bridge", reached);
    }
    const [min, max]: [number, number] = range;
    if (inside ? min >= 1 : max <= 1) return true;
    if (level === 12 || (inside ? max < 1 : min > 1)) return false;
    const rest: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
      reached ? { type: "leaf", low: boxLow, high: boxHigh, triangles: reached } : current;
    if (domain === "bridge") {
      const midpoint: AutoMovieVector3Tuple = [
        boxLow[0] + (boxHigh[0] - boxLow[0]) / 2,
        boxLow[1] + (boxHigh[1] - boxLow[1]) / 2,
        boxLow[2] + (boxHigh[2] - boxLow[2]) / 2,
      ];
      return (
        step(rest, boxLow, midpoint, level + 1) &&
        step(rest, midpoint, boxHigh, level + 1)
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
      step(rest, boxLow, left, level + 1) &&
      step(rest, right, boxHigh, level + 1)
    );
  }

  return step(node, low, high, depth, interval);
}
