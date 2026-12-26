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
): (interval: IAutoMovieMotionInterval, order: 1 | 2) => number {
  const spans: ISpan[] = [];
  for (const own of pieces) {
    if (own.body !== body) continue;
    const { start, end } = own.interval;
    const played: IAutoMovieStagedCurve | null = own.coordinates[coordinate]!;
    const knots: Set<number> = new Set([start, end]);
    for (const second of played?.times ?? [])
      if (start < second && second < end && !inner.has(second)) knots.add(second);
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
      const [q0, v0]: Float64Array = cubicBelowAdded(played, added, from, "right");
      const [q1, v1]: Float64Array = cubicBelowAdded(played, added, to, "left");
      const way: number = q1! - q0!;
      // The mean speed and the two linearly weighted means of acceleration
      // depend only on the values and rates at the ends.
      greatest = order === 1
        ? Math.max(greatest, Math.abs(way / h))
        : Math.max(greatest, Math.abs(2 * (way - v0! * h) / (h * h)), Math.abs(2 * (v1! * h - way) / (h * h)));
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
