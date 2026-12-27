import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { fadeCurve } from "../curve-writing/fadeCurve";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { foldAll } from "../leg-solving/foldAll";
import { nextReadingOf } from "../schedule-setting/nextReadingOf";
import type { ILocked } from "./ILocked";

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
  timed: Pick<ITimed, "passes" | "staging" | "reads" | "demand" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  locked: readonly ILocked[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const runs: IAutoMovieResolvedPieces[] = [];
  const stands: ReadonlyMap<number, readonly IStand[]> = joinStands(locked);
  const laid: readonly IAutoMovieResolvedPieces[] = pieces.map((entry) => {
    const own: readonly IStand[] | undefined = stands.get(entry.body);
    if (own === undefined) return entry;
    const coordinates: (IAutoMovieStagedCurve | null)[] = [...entry.coordinates];
    /** What runs out in one stretch of time, for all joints that are let go together. */
    const fades: IFade[] = [];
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

      const until: number = nextReadingOf(
        timed,
        entry,
        coordinate,
        time.end,
        own
          .filter((one) => one.coordinate === coordinate)
          .map((one) => one.interval.start),
      );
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
      const run: IAutoMovieStagedCurve | null = fadeCurve(
        "scalar",
        {
          values: Float64Array.of(value - goes[0]!),
          rates: Float64Array.of(-rate[0]!),
        },
        time.end,
        until,
      );
      if (run === null) continue;
      let fade: IFade | undefined = fades.find((one) => one.interval.start === time.end && one.interval.end === until);
      if (fade === undefined)
        fades.push(fade = { interval: { start: time.end, end: until }, coordinates: entry.coordinates.map(() => null) });
      fade.coordinates[coordinate] = run;
    }
    for (const fade of fades)
      runs.push({
        ...fade,
        body: entry.body,
        holder: entry.holder,
        place: null,
        attitude: null,
        still: new Float64Array(entry.still.length),
      });
    return { ...entry, coordinates };
  });
  return runs.length === 0
    ? { success: true, value: laid }
    : foldAll(timed, laid, runs);
}

/** A time in which one coordinate stands, with the locks that follow each other in it as one. */
interface IStand {
  readonly coordinate: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly value: number;
}

/** What the released joints of a body run out by in one stretch of time. */
interface IFade {
  readonly interval: IAutoMovieMotionInterval;
  readonly coordinates: (IAutoMovieStagedCurve | null)[];
}

/** The stands of each body in order of time. Locks of one coordinate that touch or overlap hold one value, so they are one. */
function joinStands(
  locked: readonly ILocked[],
): ReadonlyMap<number, readonly IStand[]> {
  const stands: Map<number, IStand[]> = new Map();
  for (
    const { body, coordinate, interval, value } of
    [...locked].sort((a, b) => a.interval.start - b.interval.start)
  ) {
    let own: IStand[] | undefined = stands.get(body);
    if (own === undefined) stands.set(body, (own = []));
    const before: number = own.findIndex(
      (one) => one.coordinate === coordinate && interval.start <= one.interval.end,
    );
    if (before === -1) own.push({ coordinate, interval, value });
    else {
      const old: IStand = own[before]!;
      own[before] =
        { ...old, interval: { start: old.interval.start, end: Math.max(old.interval.end, interval.end) } };
    }
  }
  return stands;
}
