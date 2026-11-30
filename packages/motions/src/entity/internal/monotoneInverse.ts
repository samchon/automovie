/*
 * The first film second at which a non-decreasing function of time reaches a
 * value, by bisection between two seconds.
 *
 * Returns `from` when the value is at or below `f(from)` and Infinity when it
 * exceeds `f(to)`. The loop halves the bracket until its halves meet in
 * binary64, which 1100 halvings bound for any interval, so the result is the
 * same on every machine and needs no tolerance.
 */
export function monotoneInverse(
  f: (seconds: number) => number,
  from: number,
  to: number,
  value: number,
): number {
  if (value <= f(from)) return from;
  if (value > f(to)) return Infinity;
  let low: number = from;
  let high: number = to;
  for (let step: number = 0; step < 1100; ++step) {
    const middle: number = low + (high - low) / 2;
    if (middle === low || middle === high) break;
    if (f(middle) < value) low = middle;
    else high = middle;
  }
  return high;
}
