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
    if (start === end) {
      own.sort(indexOverlays.byPriority);
      return [coverAll(one, own, null)];
    }
    const borders = secondsWithin(
      one.interval,
      own.flatMap(({ start, end }) => [start, end]),
    );
    let next = 0;
    const active: indexOverlays.IOverlay[] = [];
    const result: IAutoMovieResolvedPieces[] = [];
    for (let index = 1; index < borders.length; ++index) {
      const to = borders[index]!;
      const interval = { start: borders[index - 1]!, end: to };
      // Drop expired overlays in place while preserving priority order.
      let write = 0;
      for (let read = 0; read < active.length; ++read) {
        const item = active[read]!;
        if (item.end >= to) active[write++] = item;
      }
      active.length = write;
      let added = false;
      while (next < own.length && own[next]!.start <= interval.start) {
        active.push(own[next++]!);
        added = true;
      }
      if (added && active.length > 1) active.sort(indexOverlays.byPriority);
      const base = cutPieces(one, interval);
      result.push(active.length === 0 ? base : coverAll(base, active, interval));
    }
    return result;
  }
}

/** Apply all active runs in priority order onto `below` with a single coordinate/still allocation. */
function coverAll(
  below: IAutoMovieResolvedPieces,
  runs: readonly indexOverlays.IOverlay[],
  interval: IAutoMovieMotionInterval | null,
): IAutoMovieResolvedPieces {
  let holder = below.holder;
  let place = below.place;
  let attitude = below.attitude;
  const coordinates: (IAutoMovieStagedCurve | null)[] = below.coordinates.slice();
  const still: Float64Array = below.still.slice();
  for (let i = 0; i < runs.length; ++i) {
    const piece = runs[i]!.piece;
    const run = interval === null ? piece : cutPieces(piece, interval);
    if (run.place !== null) {
      holder = run.holder;
      place = run.place;
      attitude = run.attitude;
    }
    for (let c = 0; c < coordinates.length; ++c) {
      const over = run.coordinates[c] ?? null;
      if (over !== null) {
        coordinates[c] = over;
        still[c] = run.still[c]!;
      }
    }
  }
  return { ...below, holder, place, attitude, coordinates, still };
}
