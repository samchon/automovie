/** Number of the piece that holds a parameter, the later one at a knot. */
export function trackPiece(knots: ArrayLike<number>, place: number): number {
  let low: number = 0;
  let high: number = knots.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (knots[middle] <= place) low = middle;
    else high = middle;
  }
  return low;
}
