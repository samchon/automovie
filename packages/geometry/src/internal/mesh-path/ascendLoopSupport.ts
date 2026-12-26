/**
 * Walk a closed 2D loop in both directions from `start` along a unit support
 * direction while dips below the running maximum stay within `tolerance`,
 * returning the loop index with the greatest support reached.
 *
 * Dips shallower than `tolerance` are merged into the same peak rather than
 * splitting hills, following 0-dimensional superlevel-set persistence on a 1D
 * cyclic function.
 *
 * @reference [Edelsbrunner, Letscher and Zomorodian (2002)](https://doi.org/10.1007/s00454-002-2885-2): topological persistence threshold for merging shallow excursions
 */
export function ascendLoopSupport(
  loop: readonly (readonly [number, number])[],
  direction: readonly [number, number],
  start: number,
  tolerance: number,
): number {
  const count: number = loop.length;
  const height = (index: number): number => {
    const point: readonly [number, number] = loop[index]!;
    return point[0] * direction[0] + point[1] * direction[1];
  };
  let best: number = start;
  for (const step of [1, count - 1]) {
    let top: number = start;
    for (
      let walked: number = 1, i: number = (start + step) % count;
      walked < count;
      ++walked, i = (i + step) % count
    ) {
      if (height(i) < height(top) - tolerance) break;
      if (height(i) > height(top)) top = i;
    }
    if (height(top) > height(best)) best = top;
  }
  return best;
}
