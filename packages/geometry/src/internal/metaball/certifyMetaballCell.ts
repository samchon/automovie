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
    reached: IMetaballSupport[],
  ) => [number, number],
  depth: number = 0,
  interval?: [number, number],
): boolean {
  const inside: boolean = domain !== "outside";
  const reached: IMetaballSupport[] = [];
  const [min, max]: [number, number] =
    interval ?? bounds(node, low, high, domain === "bridge", reached);
  if (inside ? min >= 1 : max <= 1) return true;
  if (depth === 12 || (inside ? max < 1 : min > 1)) return false;
  const rest: IAutoMovieMeshQueryHierarchy<IMetaballSupport> =
    interval ? node : { type: "leaf", low, high, triangles: reached };
  if (domain === "bridge") {
    const midpoint: AutoMovieVector3Tuple = [
      low[0] + (high[0] - low[0]) / 2,
      low[1] + (high[1] - low[1]) / 2,
      low[2] + (high[2] - low[2]) / 2,
    ];
    return (
      certifyMetaballCell(rest, low, midpoint, domain, bounds, depth + 1) &&
      certifyMetaballCell(rest, midpoint, high, domain, bounds, depth + 1)
    );
  }
  let axis: number = 0;
  for (let i: number = 1; i < 3; ++i)
    if (high[i]! - low[i]! > high[axis]! - low[axis]!) axis = i;
  const left: AutoMovieVector3Tuple = [...high];
  const right: AutoMovieVector3Tuple = [...low];
  const middle: number = low[axis]! + (high[axis]! - low[axis]!) / 2;
  left[axis] = middle;
  right[axis] = middle;
  return (
    certifyMetaballCell(rest, low, left, domain, bounds, depth + 1) &&
    certifyMetaballCell(rest, right, high, domain, bounds, depth + 1)
  );
}
