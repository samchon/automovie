/*
 * The first time at which a non-decreasing function of time reaches a value,
 * by bisection between two times.
 *
 * The reader returns `start` when the value is at or below `f(start)` and
 * Infinity when it exceeds `f(end)`. The loop halves the bracket until its
 * halves meet in binary64, which 1100 halvings bound for any interval, so the
 * result is the same on every machine and needs no tolerance.
 */
export function prepareMonotoneInverse(
  f: (t: number) => number,
  start: number,
  end: number,
): (value: number) => number {
  const atStart: number = f(start);
  const atEnd: number = f(end);
  return (value: number): number => {
    if (value <= atStart) return start;
    if (value > atEnd) return Infinity;
    let low: number = start;
    let high: number = end;
    for (let step: number = 0; step < 1100; ++step) {
      const middle: number = low + (high - low) / 2;
      if (middle === low || middle === high) break;
      if (f(middle) < value) low = middle;
      else high = middle;
    }
    return high;
  };
}
