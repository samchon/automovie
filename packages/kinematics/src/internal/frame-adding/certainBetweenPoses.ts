import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { cubicBelowAdded } from "./cubicBelowAdded";

/**
 * Bound the speed or acceleration required between consecutive poses on a coordinate.
 *
 * The mean speed and the two linearly weighted means of acceleration depend only on
 * the values and rates at the ends. A knot introduced solely to draw an addition or
 * correction contributes no new pose. An independent boundary there still counts.
 */
export function certainBetweenPoses(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  coordinate: number,
  added: readonly IAutoMovieStagedCurve[],
  inner: ReadonlySet<number>,
  borders: readonly number[],
  interval: IAutoMovieMotionInterval,
  order: 1 | 2,
): number {
  let greatest: number = 0;
  for (const own of pieces) {
    if (own.body !== body) continue;
    const { start, end } = own.interval;
    const played: IAutoMovieStagedCurve | null = own.coordinates[coordinate]!;
    const knots: readonly number[] = [...(played?.times ?? [])].filter(
      (second) => !inner.has(second),
    );
    const seconds: readonly number[] = [
      ...new Set([start, end, ...[...borders, ...knots].filter((second) => start < second && second < end)]),
    ].sort((a, b) => a - b);
    for (let index: number = 1; index < seconds.length; ++index) {
      const [from, to]: readonly [number, number] = [
        seconds[index - 1]!,
        seconds[index]!,
      ];
      if (to < interval.start || interval.end < from) continue;
      if (
        interval.start < interval.end &&
        (to === interval.start ||
        interval.end === from)
      )
        continue;
      const h: number = to - from;
      const [q0, v0]: Float64Array = cubicBelowAdded(
        played,
        added,
        from,
        "right",
      );
      const [q1, v1]: Float64Array = cubicBelowAdded(played, added, to, "left");
      const way: number = q1! - q0!;
      const means: readonly number[] =
        order === 1
          ? [way / h]
          : [(2 * (way - v0! * h)) / (h * h), (2 * (v1! * h - way)) / (h * h)];
      greatest = Math.max(greatest, ...means.map(Math.abs));
    }
  }
  return greatest;
}
