/** One search serves both limits of a range and identifies its interior knots. */
export function firstRigRowAbove(rows: Float64Array, stride: number, at: number): number {
  let lo = 0;
  let hi = rows.length / stride;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (rows[mid * stride]! <= at) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
