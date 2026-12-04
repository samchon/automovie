/*
 * Binary search in an admitted increasing knot list; outside queries use an
 * end interval. No query state survives.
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
