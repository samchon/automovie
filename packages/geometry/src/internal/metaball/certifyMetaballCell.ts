import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Prove a same-sign cell has no opposite-side interior by interval bisection.
 *
 * Bisect the longest dimension of a box or the parameter of an edge. Twelve splits
 * allow four per cube axis or twelve on a line. Unresolved intervals after this
 * limit count as uncertainty even if the original corners all agree.
 */
export function certifyMetaballCell(
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
  domain: "inside" | "outside" | "bridge",
  bounds: (
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    segment: boolean,
  ) => [number, number],
  depth: number = 0,
  interval: [number, number] = bounds(low, high, domain === "bridge"),
): boolean {
  const inside: boolean = domain !== "outside";
  const [min, max] = interval;
  if (inside ? min >= 1 : max <= 1) return true;
  if (depth === 12 || (inside ? max < 1 : min > 1)) return false;
  if (domain === "bridge") {
    const midpoint: AutoMovieVector3Tuple = [
      low[0] + (high[0] - low[0]) / 2,
      low[1] + (high[1] - low[1]) / 2,
      low[2] + (high[2] - low[2]) / 2,
    ];
    return (
      certifyMetaballCell(low, midpoint, domain, bounds, depth + 1) &&
      certifyMetaballCell(midpoint, high, domain, bounds, depth + 1)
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
    certifyMetaballCell(low, left, domain, bounds, depth + 1) &&
    certifyMetaballCell(right, high, domain, bounds, depth + 1)
  );
}
