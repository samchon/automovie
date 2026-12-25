import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ILooseRun } from "../loose-running/ILooseRun";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { chainParted } from "./chainParted";
import { cutParted } from "./cutParted";
import { cutPieces } from "./cutPieces";

/**
 * Put what moved by itself into the movement that is played.
 *
 * A run gives the root of a free body and the loose joints. Over its seconds these take the place of
 * what was there, and every other coordinate keeps its curve. A link that came off is off for good, also
 * behind the runs, and one that was off already lies where it was before the first of them moves it.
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
  const off: ReadonlyMap<number, NonNullable<IAutoMovieResolvedPieces["parted"]>> = new Map(
    [...new Set(laid.map(({ body }) => body))].map((body) => {
      const own = laid.filter((one) => one.body === body);
      const below = pieces.filter((one) => one.body === body);
      const moved = own.flatMap(({ parted = [] }) => parted);
      const before = below.map(({ interval, parted = [] }) => ({
        interval,
        parted: parted.filter((one) => moved.every(
          ({ link, place }) => link !== one.link || one.place.times[0]! < place.times[0]!,
        )),
      }));
      return [
        body,
        chainParted(
          [...before, ...own],
          Math.max(...below.map(({ interval }) => interval.end)),
        ),
      ];
    }),
  );
  return pieces.flatMap(layOn).map((one) => {
    const parted = off.get(one.body) ?? [];
    return parted.length === 0 ? one : { ...one, ...cutParted(parted, one.interval) };
  });

  function layOn(one: IAutoMovieResolvedPieces): readonly IAutoMovieResolvedPieces[] {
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
  }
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
