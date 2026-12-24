import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ILocked } from "./ILocked";
import type { ITimed } from "./ITimed";
import { foldAll } from "./foldAll";
import { overwriteCurve } from "./overwriteCurve";
import { standCurve } from "./standCurve";

/**
 * Let locked coordinates stand at their value, and go on from it when they are released.
 *
 * Behind a lock the coordinate sets out from rest. What it is away from the movement below runs
 * out, in value and in rate, until the next second at which something reads it, so what is solved
 * there stays as it is. Where nothing reads it any more, it runs out until the body ends.
 *
 * It is a closed form of the movement below, made anew from each new one and never added to an
 * older one. A coordinate that would not have moved keeps its curve.
 *
 * @param pieces One entry for each body over its whole time, before the roots are carried, because
 *   what is held follows the joints of its holder.
 */
export function releaseLocks(
  timed: Pick<ITimed, "passes" | "staging" | "reads" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  locked: readonly ILocked[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { passes, staging } = timed;
  const runs: IAutoMovieResolvedPieces[] = [];
  const stands: readonly IStand[] = joinStands(locked);
  const laid: readonly IAutoMovieResolvedPieces[] = pieces.map((entry) => {
    const own: readonly IStand[] = stands.filter(
      ({ body }) => body === entry.body,
    );
    if (own.length === 0) return entry;
    const coordinates: (IAutoMovieStagedCurve | null)[] = [...entry.coordinates];
    for (const { coordinate, interval, value } of own) {
      const life: IAutoMovieMotionInterval = entry.interval;
      const time: IAutoMovieMotionInterval = {
        start: Math.max(life.start, interval.start),
        end: Math.min(life.end, interval.end),
      };
      if (time.start >= time.end) continue;
      const curve: IAutoMovieStagedCurve | null = coordinates[coordinate]!;
      if (curve === null && entry.still[coordinate] === value) continue;
      const below: IAutoMovieStagedCurve = curve ?? standCurve("scalar", [entry.still[coordinate]!], life);
      coordinates[coordinate] = overwriteCurve({ kind: "scalar", before: below, curve: null, values: Float64Array.of(value), time, life });
      if (time.end >= life.end) continue;

      const until: number = nextReading(timed, entry, coordinate, time.end, own);
      const [goes, rate]: readonly [Float64Array, Float64Array] = [
        new Float64Array(1),
        new Float64Array(1),
      ];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        below,
        time.end,
        "right",
        goes,
        rate,
      );
      if (goes[0] === value && rate[0] === 0) continue;
      const coefficients: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        0,
        until - time.end,
        value - goes[0]!,
        -rate[0]!,
        0,
        0,
      );
      const run: IAutoMovieStagedCurve = {
        kind: "scalar",
        width: 1,
        times: Float64Array.of(time.end, until),
        coefficients,
      };
      runs.push({
        body: entry.body,
        interval: { start: time.end, end: until },
        holder: entry.holder,
        place: null,
        attitude: null,
        coordinates: entry.coordinates.map((_, index) => (index === coordinate
          ? run
          : null)),
        still: new Float64Array(entry.still.length),
      });
    }
    return { ...entry, coordinates };
  });
  return runs.length === 0
    ? { success: true, value: laid }
    : foldAll(passes, laid, runs, staging.staging.tolerance);
}

/** A time in which one coordinate stands, with the locks that follow each other in it as one. */
interface IStand {
  readonly body: number;
  readonly coordinate: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly value: number;
}

/** Locks of one coordinate that touch or overlap hold one value, so they are one. */
function joinStands(locked: readonly ILocked[]): readonly IStand[] {
  const stands: IStand[] = [];
  for (
    const { body, coordinate, interval, value } of
    [...locked].sort((a, b) => a.interval.start - b.interval.start)
  ) {
    const before: number = stands.findIndex(
      (one) => one.body === body && one.coordinate === coordinate && interval.start <= one.interval.end,
    );
    if (before === -1) stands.push({ body, coordinate, interval, value });
    else {
      const old: IStand = stands[before]!;
      stands[before] =
        { ...old, interval: { start: old.interval.start, end: Math.max(old.interval.end, interval.end) } };
    }
  }
  return stands;
}

/** The next second behind another one at which a statement or a lock reads a coordinate, or the end of its body. */
function nextReading(
  { staging, reads, schedule }: Pick<ITimed, "staging" | "reads" | "schedule">,
  { body, interval }: IAutoMovieResolvedPieces,
  coordinate: number,
  second: number,
  stands: readonly IStand[],
): number {
  const moments: Iterable<number> = Array.from(reads.bodies[body]!.coordinates[coordinate]!).flatMap(
    (statement) => {
      const { from, to, moments: named } = staging.statements[statement]!;
      return [from, to, ...named].filter((moment) => moment >= 0).map(
        (moment) => schedule.seconds[moment]!,
      );
    },
  );
  const begins: readonly number[] = stands.filter((one) => one.coordinate === coordinate).map(
    (one) => one.interval.start,
  );
  return Math.min(
    interval.end,
    ...[...moments, ...begins].filter((one) => one > second),
  );
}
