import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { ITimed } from "../leg-solving/ITimed";
import { cubicBelowAdded } from "./cubicBelowAdded";

/**
 * Give the greatest speed or acceleration that a coordinate has without its additions on every way through
 * the same poses.
 *
 * The values and the rates at both ends of a time have means that no way between them can change:
 * `(q1 - q0) / h` for a speed, `2 (q1 - q0 - v0 h) / h^2` and `2 (v1 h - q1 + q0) / h^2` for an
 * acceleration. Any two seconds serve, and those nearest to each other say most. A knot that only
 * an addition has made is no pose of the movement below, so it divides nothing.
 *
 * @param parts The additions of one coordinate of one body, one at least.
 * @param interval Time in which the limit is passed.
 */
export function certainBelowAdded(
  { phases }: Pick<ITimed["schedule"], "phases">,
  pieces: readonly IAutoMovieResolvedPieces[],
  parts: readonly AutoMovieKinematicsMotionAddition.IPart[],
  interval: IAutoMovieMotionInterval,
  order: 1 | 2,
): number {
  const { body, coordinate } = parts[0]!;
  const added: readonly IAutoMovieStagedCurve[] = parts.map(
    ({ curve }) => curve,
  );
  const inner: ReadonlySet<number> = new Set(
    added.flatMap(({ times }) => [...times].slice(1, -1)),
  );
  const borders: readonly number[] = [
    ...added.flatMap(({ times }) => [times[0]!, times.at(-1)!]),
    ...phases.flatMap(({ interval: { start, end } }) => [start, end]),
  ];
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
