/**
 * Pair two sampled lid arcs by reciprocal nearest neighbours.
 *
 * Both paths are cumulative chord lengths normalized from zero to one.
 * Walk each path against the other, keeping the first sample at a repeated
 * distance. As in PCL, keep only matches that agree in both directions.
 *
 * @param a First arc's coordinates in traversal order.
 * @param b Second arc's coordinates in the same direction.
 * @returns Interior pairs of indices in increasing order.
 */
export function matchHumanLidArcs(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
): [number, number][] {
  if (a.length < 3 || b.length < 3) return [];
  const nearestB: Int32Array = new Int32Array(a.length);
  const pairs: [number, number][] = [];
  walk(a, b, (i, j) => {
    nearestB[i] = j;
  });
  walk(b, a, (j, i) => {
    if (i > 0 && i + 1 < a.length && nearestB[i] === j) pairs.push([i, j]);
  });
  return pairs;
}

/** The nearest station is one of the two bracketing the sample. */
function walk(
  from: ArrayLike<number>,
  to: ArrayLike<number>,
  visit: (sample: number, station: number) => void,
): void {
  let lower: number = 0;
  let upper: number = 0;
  let right: number = to[0]!;
  let left: number = right;
  for (let i: number = 1; i + 1 < from.length; ++i) {
    const x: number = from[i]!;
    while (right < x) {
      lower = upper;
      left = right;
      do {
        if (++upper === to.length) {
          right = Infinity;
          break;
        }
        right = to[upper]!;
      } while (right === left);
    }
    visit(i, x - left <= right - x ? lower : upper);
  }
}
