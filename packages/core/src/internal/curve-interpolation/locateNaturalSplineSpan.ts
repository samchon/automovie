/**
 * Locate the span of a natural spline that reads an abscissa.
 *
 * The first span whose right knot is > x, else the last span: an interior knot
 * opens the span on its right, so the read there starts at t = 0 on the knot's
 * own value, as a sorted search's right-side insertion point does.
 */
export function locateNaturalSplineSpan(
  xs: readonly number[],
  x: number,
): number {
  let lo: number = 0;
  let hi: number = xs.length - 2;
  while (lo < hi) {
    const middle: number = lo + Math.floor((hi - lo) / 2);
    if (x < xs[middle + 1]!) hi = middle;
    else lo = middle + 1;
  }
  return lo;
}
