import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cubicBelowAdded } from "./cubicBelowAdded";

/**
 * Bound speed and acceleration between consecutive poses on a coordinate.
 *
 * Index the times once for all misses of the coordinate. Each piece of a
 * body begins where its holder changes, so the two sides stay independent.
 * A time shared with another pose counts even on an addition or correction.
 */
export function certainBetweenPoses(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  coordinate: number,
  added: readonly IAutoMovieStagedCurve[],
  inner: ReadonlySet<number>,
  borders: readonly number[],
  ranges: ReadonlyMap<number, readonly [number, number]>,
  freeRates: ReadonlySet<number> = new Set(),
): (interval: IAutoMovieMotionInterval, order: 1 | 2) => number {
  const spans: ISpan[] = [];
  for (const own of pieces) {
    if (own.body !== body) continue;
    const { start, end } = own.interval;
    const played: IAutoMovieStagedCurve | null = own.coordinates[coordinate]!;
    const knots: Set<number> = new Set([start, end]);
    for (const second of played?.times ?? [])
      if (start < second && second < end && !inner.has(second))
        knots.add(second);
    for (const second of borders)
      if (start < second && second < end) knots.add(second);
    const seconds: number[] = [...knots].sort((a, b) => a - b);
    for (let index: number = 1; index < seconds.length; ++index)
      spans.push({ from: seconds[index - 1]!, to: seconds[index]!, played });
  }
  return ({ start, end }, order) => {
    const point: boolean = start === end;
    let first: number = 0;
    let last: number = spans.length;
    while (first < last) {
      const mid: number = Math.floor((first + last) / 2);
      const { to } = spans[mid]!;
      if (to < start || (!point && to === start)) first = mid + 1;
      else last = mid;
    }
    let greatest: number = 0;
    for (let i: number = first; i < spans.length; ++i) {
      const { from, to, played } = spans[i]!;
      if (end < from || (!point && end === from)) break;
      const h: number = to - from;
      const [q0, v0]: Float64Array = cubicBelowAdded(
        played,
        added,
        from,
        "right",
        true,
      );
      const [q1, v1]: Float64Array = cubicBelowAdded(played, added, to, "left", true);
      const startRange = ranges.get(from);
      const endRange = ranges.get(to);
      // The goal bounds the played value. Subtract the addition on the
      // same side as the pose before taking the interval of displacements.
      const atStart = startRange && added.length
        ? cubicBelowAdded(null, added, from, "right")[0]!
        : 0;
      const atEnd = endRange && added.length
        ? cubicBelowAdded(null, added, to, "left")[0]!
        : 0;
      const least = (endRange ? endRange[0] + atEnd : q1!) -
        (startRange ? startRange[1] + atStart : q0!);
      const most = (endRange ? endRange[1] + atEnd : q1!) -
        (startRange ? startRange[0] + atStart : q0!);
      // Minimize each mean over the allowed travel. A range states no
      // rate, so only a fixed end can supply its weighted acceleration.
      const distance = (way: number): number => Math.max(
        0,
        least - way,
        way - most,
      );
      if (order === 1) greatest = Math.max(greatest, distance(0) / h);
      else {
        if (!startRange && !freeRates.has(from))
          greatest = Math.max(greatest, 2 * distance(v0! * h) / (h * h));
        if (!endRange && !freeRates.has(to))
          greatest = Math.max(greatest, 2 * distance(v1! * h) / (h * h));
      }
    }
    return greatest;
  };
}

/** A pair of poses on the same played curve. */
interface ISpan {
  readonly from: number;
  readonly to: number;
  readonly played: IAutoMovieStagedCurve | null;
}
