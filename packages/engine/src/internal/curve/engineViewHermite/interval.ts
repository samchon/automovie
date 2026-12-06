/**
 * Find the knot interval of a parameter by binary search.
 *
 * Outside queries use an end interval.
 */
export function interval(xs: readonly number[], x: number): number {
  let lo: number = 0;
  let hi: number = xs.length - 1;
  while (hi - lo > 1) {
    const middle: number = (lo + hi) >> 1;
    if (xs[middle]! <= x) lo = middle;
    else hi = middle;
  }
  return lo;
}
