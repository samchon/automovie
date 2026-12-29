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
import { groupPieces } from "./groupPieces";
import { indexOverlays } from "./indexOverlays";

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
  const overlays = groupPieces(laid);
  const originals = pieces.some(({ parted }) => parted?.length) || laid.some(({ parted }) => parted?.length)
    ? groupPieces(pieces)
    : null;
  const off: ReadonlyMap<number, NonNullable<IAutoMovieResolvedPieces["parted"]>> = new Map(
    !originals ? [] : [...overlays].map(([body, own]) => {
      const below = originals.get(body) ?? [];
      const moved = own.flatMap(({ parted = [] }) => parted);
      if (moved.length === 0 && !below.some(({ parted }) => parted?.length))
        return [body, []];
      const before = below.map(({ interval, parted = [] }) => ({
        interval,
        parted: parted.filter((one) =>
          moved.every(
            ({ link, place }) => link !== one.link || one.place.times[0]! < place.times[0]!,
          ),
        ),
      }));
      return [
        body,
        chainParted(
          [...before, ...own],
          below.reduce((end, one) => Math.max(end, one.interval.end), -Infinity),
        ),
      ];
    }),
  );
  const find = new Map(
    [...overlays].map(([body, list]) => [body, indexOverlays(list)]),
  );
  const joined = pieces.flatMap(layOn);
  if (!originals) return joined;
  return joined.map((one) => {
    const parted = off.get(one.body) ?? [];
    return parted.length === 0
      ? one
      : { ...one, ...cutParted(parted, one.interval) };
  });

  function layOn(
    one: IAutoMovieResolvedPieces,
  ): readonly IAutoMovieResolvedPieces[] {
    const { start, end }: IAutoMovieMotionInterval = one.interval;
    const own = find.get(one.body)?.(one.interval) ?? [];
    if (own.length === 0) return [one];
    if (start === end)
      return [own.sort(indexOverlays.byPriority).reduce((
      below,
      item,
    ) => cover(below, item.piece), one)];
    const borders = secondsWithin(
      one.interval,
      own.flatMap(({ start, end }) => [start, end]),
    );
    let next = 0;
    let active: indexOverlays.IOverlay[] = [];
    return borders.slice(1).map((to, index) => {
      const interval = { start: borders[index]!, end: to };
      while (next < own.length && own[next]!.start <= interval.start)
        active.push(own[next++]!);
      active = active.filter((item) => item.end >= to);
      return active.sort(indexOverlays.byPriority).reduce(
        (below, item) => cover(below, cutPieces(item.piece, interval)),
        cutPieces(one, interval),
      );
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
