/**
 * Find the span of positive length that holds a parameter between the first and
 * the last knot.
 *
 * @param left Whether a knot belongs to the span that ends there.
 * @returns The index of the knot where the span begins.
 */
export function findSplineSpan(
  knots: readonly number[],
  time: number,
  left: boolean,
): number {
  const start: number = knots[0]!, end: number = knots[knots.length - 1]!;
  // The ends belong to the only span that they have.
  const before: boolean = time === end || (left && time !== start);
  let low: number = 0, high: number = knots.length;
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (before ? knots[middle]! < time : knots[middle]! <= time)
      low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
