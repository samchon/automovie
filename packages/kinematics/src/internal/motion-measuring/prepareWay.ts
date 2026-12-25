import type { AutoMovieCompilerSide } from "@automovie/interface";

import { GAUSS_LEGENDRE_4 } from "../motion-path/geometry/GAUSS_LEGENDRE_4";
import type { IMeasureOpen } from "./IMeasureOpen";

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
    const half: number = (end - start) / 2;
    for (const [node, weight] of GAUSS_LEGENDRE_4) {
      const speed: Sums | IMeasureOpen = speeds(
        start + half + half * node,
        "right",
      );
      if ("type" in speed) return speed;
      const part: Sums = speed.map((one) => weight * half * one);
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

  // Precompute cumulative Gauss-Legendre-4 sums at every cut >= begun once in prepareWay
  // so reads binary-search in O(log K) and integrate at most one partial interval.
  const knotTimes: number[] = [begun];
  const knotSums: (Sums | null)[] = [null];
  const orderedCuts: readonly number[] = [...new Set(cuts)]
    .filter((cut) => cut > begun)
    .sort((a, b) => a - b);
  let openFailure: IMeasureOpen | null = null;
  let failedAt: number = Infinity;
  for (const cut of orderedCuts) {
    const prevTime: number = knotTimes[knotTimes.length - 1]!;
    const first: Sums | IMeasureOpen = integrate(prevTime, cut);
    if ("type" in first) {
      openFailure = first;
      failedAt = cut;
      break;
    }
    const next: Sums | IMeasureOpen = refine(prevTime, cut, first);
    if ("type" in next) {
      openFailure = next;
      failedAt = cut;
      break;
    }
    const prevSum: Sums | null = knotSums[knotSums.length - 1]!;
    knotTimes.push(cut);
    knotSums.push(prevSum === null ? next : add(prevSum, next));
  }
  const knotCache: Map<number, Sums> = new Map();
  for (let i: number = 1; i < knotTimes.length; ++i)
    if (knotSums[i] !== null) knotCache.set(knotTimes[i]!, knotSums[i]!);
  // Bounded recent off-knot cache (proportional to live subdivision work, never growing unboundedly).
  const recentOffKnot: Map<number, Sums> = new Map();

  return (second) => {
    const atKnot: Sums | undefined = knotCache.get(second);
    if (atKnot !== undefined) return atKnot;
    const cached: Sums | undefined = recentOffKnot.get(second);
    if (cached !== undefined) {
      recentOffKnot.delete(second);
      recentOffKnot.set(second, cached);
      return cached;
    }
    if (openFailure !== null && second >= failedAt) return openFailure;
    // Binary search `knotTimes` for the largest knot <= second.
    let low: number = 0;
    let high: number = knotTimes.length - 1;
    while (low < high) {
      const mid: number = (low + high + 1) >> 1;
      if (knotTimes[mid]! <= second) low = mid;
      else high = mid - 1;
    }
    const from: number = knotTimes[low]!;
    const base: Sums | null = knotSums[low]!;
    if (second <= from && base !== null) return base;
    const first: Sums | IMeasureOpen = integrate(from, second);
    if ("type" in first) return first;
    const delta: Sums | IMeasureOpen = second > from
      ? refine(from, second, first)
      : first;
    if ("type" in delta) return delta;
    const result: Sums = base === null ? delta : add(base, delta);
    if (recentOffKnot.size >= MAX_OFF_KNOT) {
      const oldest: number | undefined = recentOffKnot.keys().next().value;
      if (oldest !== undefined) recentOffKnot.delete(oldest);
    }
    recentOffKnot.set(second, result);
    return result;
  };
}

/** Maximum off-knot integrals retained for live subdivision reuse. */
const MAX_OFF_KNOT: number = 64;

type Sums = readonly number[];
