import { AutoMovieCoreMath } from "@automovie/core";

import type { IBisectClosed } from "./IBisectClosed";

/**
 * The zero of a monotonic residual on [-range, range] degrees, or the end
 * nearer to it when it has none there: the bracket closed to the width 40
 * bisections leave, by false position on the residual and bisection for
 * whatever width that leaves (`bracketedCrossing`), and its middle taken.
 */
export function bisect(
  residual: (angle: number) => number,
  range: number,
): number {
  const a: number = residual(-range);
  const b: number = residual(range);
  if (a * b > 0) return Math.abs(a) < Math.abs(b) ? -range : range;
  const closed: IBisectClosed = AutoMovieCoreMath.bracketedCrossing({
    f: residual,
    past: (value: number): boolean => value * a <= 0,
    low: -range,
    high: range,
    known: { low: a, high: b },
    tolerance: 2 * range * 2 ** -40,
  });
  return (closed.low + closed.high) / 2;
}
