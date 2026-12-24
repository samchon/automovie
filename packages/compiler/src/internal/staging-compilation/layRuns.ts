import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ILooseRun } from "./ILooseRun";
import { cutPieces } from "./cutPieces";
import { secondsWithin } from "./secondsWithin";

/**
 * Put what moved by itself into the movement that is played.
 *
 * A run gives the root of a free body and the loose joints. Over its seconds these take the place of
 * what was there, and every other coordinate keeps its curve.
 *
 * @param pieces The movement as it is played, whose entries of one body follow each other.
 */
export function layRuns(
  pieces: readonly IAutoMovieResolvedPieces[],
  runs: readonly Pick<ILooseRun, "pieces">[],
): readonly IAutoMovieResolvedPieces[] {
  const laid: readonly IAutoMovieResolvedPieces[] = runs.flatMap(
    (run) => run.pieces,
  );
  if (laid.length === 0) return pieces;
  return pieces.flatMap((one) => {
    const { start, end }: IAutoMovieMotionInterval = one.interval;
    const own: readonly IAutoMovieResolvedPieces[] = laid.filter(
      ({ body, interval }) =>
        body === one.body && (start === end ? interval.start <= start && end <= interval.end : interval.start < end && start < interval.end),
    );
    if (own.length === 0) return [one];
    if (start === end) return [own.reduce(cover, one)];
    const borders: readonly number[] = secondsWithin(one.interval, own.flatMap((
      { interval },
    ) => [interval.start, interval.end]));
    return borders.slice(1).map((to, index) => {
      const interval: IAutoMovieMotionInterval = { start: borders[index]!, end: to };
      return own
        .filter((run) => run.interval.start <= interval.start && interval.end <= run.interval.end)
        .reduce((below, run) => cover(below, cutPieces(run, interval)), cutPieces(one, interval));
    });
  });
}

/** Take what a run states, and the rest from below it. */
function cover(
  below: IAutoMovieResolvedPieces,
  run: IAutoMovieResolvedPieces,
): IAutoMovieResolvedPieces {
  const root = run.place === null
    ? {}
    : { holder: run.holder, place: run.place, attitude: run.attitude };
  return {
    ...below,
    ...root,
    coordinates: below.coordinates.map(
      (curve, coordinate): IAutoMovieStagedCurve | null => run.coordinates[coordinate] ?? curve,
    ),
    still: below.still.map(
      (value, coordinate) => ((run.coordinates[coordinate] ?? null) === null
        ? value
        : run.still[coordinate]!),
    ),
  };
}
