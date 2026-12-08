import { AutoMovieEngineMath } from "@automovie/engine";

/**
 * The first time at which a non-decreasing function of time reaches a value,
 * by bisection between two times.
 *
 * The reader returns `start` when the value is at or below `f(start)` and
 * Infinity when it exceeds `f(end)`. The engine's bisection runs to adjacent
 * doubles under a tolerance below every binary64 spacing, so the result is
 * the same on every machine and needs no tolerance of its own: a monotone
 * condition has one adjacent pair at its boundary, whatever the midpoints.
 */
export function prepareMonotoneInverse(
  f: (t: number) => number,
  start: number,
  end: number,
  atStart: number = f(start),
  atEnd: number = f(end),
): (value: number) => number {
  return (value: number): number => {
    if (value <= atStart) return start;
    if (value > atEnd) return Infinity;
    return AutoMovieEngineMath.bracketedBisection(
      (t: number): boolean => f(t) < value,
      start,
      end,
      Number.MIN_VALUE,
    );
  };
}
