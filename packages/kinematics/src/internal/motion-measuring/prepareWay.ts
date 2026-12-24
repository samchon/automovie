import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";

/** Places in (0, 1) and weights of the four points that integrate degree 7 exactly. */
const INNER: number = Math.sqrt(3 / 7 - (2 / 7) * Math.sqrt(6 / 5));
const OUTER: number = Math.sqrt(3 / 7 + (2 / 7) * Math.sqrt(6 / 5));
const GAUSS: readonly (readonly [number, number])[] = [
  [(1 - OUTER) / 2, (18 - Math.sqrt(30)) / 72],
  [(1 - INNER) / 2, (18 + Math.sqrt(30)) / 72],
  [(1 + INNER) / 2, (18 + Math.sqrt(30)) / 72],
  [(1 + OUTER) / 2, (18 - Math.sqrt(30)) / 72],
];

/**
 * Prepare the sums of some speeds since a begin.
 *
 * A part of the time is halved until both halves agree with the whole within its share of a
 * quarter of the resolution. What was summed up to one second is kept for the next one.
 *
 * @param props.cuts Seconds at which the speeds are not smooth, in rising order.
 * @param props.whole Seconds over which the error may add up.
 * @param props.resolution Greatest error of a sum over them, four times.
 * @param props.shortest Seconds below which nothing is halved.
 * @returns The sums at a second that does not lie before the begin.
 */
export function prepareWay(props: {
  readonly speeds: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => Sums | IMeasureOpen;
  readonly begun: number;
  readonly cuts: readonly number[];
  readonly whole: number;
  readonly resolution: number;
  readonly shortest: number;
}): (second: number) => Sums | IMeasureOpen {
  const { speeds, begun, cuts, whole: length, resolution, shortest } = props;
  const add = (one: Sums, other: Sums): Sums => one.map(
    (value, index) => value + other[index]!,
  );

  const integrate = (start: number, end: number): Sums | IMeasureOpen => {
    let sum: Sums | null = null;
    for (const [share, weight] of GAUSS) {
      const speed: Sums | IMeasureOpen = speeds(
        start + share * (end - start),
        "right",
      );
      if ("type" in speed) return speed;
      const part: Sums = speed.map((one) => weight * (end - start) * one);
      sum = sum === null ? part : add(sum, part);
    }
    return sum!;
  };
  const refine = (
    start: number,
    end: number,
    whole: Sums,
  ): Sums | IMeasureOpen => {
    const middle: number = start + (end - start) / 2;
    const one: Sums | IMeasureOpen = integrate(start, middle);
    if ("type" in one) return one;
    const other: Sums | IMeasureOpen = integrate(middle, end);
    if ("type" in other) return other;
    const both: Sums = add(one, other);
    const allowed: number = (resolution / 4) * ((end - start) / length);
    if (
      end - start <= shortest ||
      both.every((value, index) => Math.abs(value - whole[index]!) <= allowed)
    )
      return both;
    const left: Sums | IMeasureOpen = refine(start, middle, one);
    if ("type" in left) return left;
    const right: Sums | IMeasureOpen = refine(middle, end, other);
    return "type" in right ? right : add(left, right);
  };

  const known: Map<number, Sums> = new Map();
  return (second) => {
    const before: Sums | undefined = known.get(second);
    if (before) return before;
    const from: number = Math.max(
      begun,
      ...[...known.keys()].filter((one) => one < second),
    );
    let way: Sums | null = known.get(from) ?? null;
    let last: number = from;
    for (
      const to of
      [...cuts.filter((cut) => cut > from && cut < second), second]
    ) {
      const first: Sums | IMeasureOpen = integrate(last, to);
      if ("type" in first) return first;
      const next: Sums | IMeasureOpen = to > last
        ? refine(last, to, first)
        : first;
      if ("type" in next) return next;
      way = way === null ? next : add(way, next);
      last = to;
    }
    known.set(second, way!);
    return way!;
  };
}

type Sums = readonly number[];
