import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../piece-joining/findPieces";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ILocked } from "./ILocked";
import { tiedToLocked } from "./tiedToLocked";

/**
 * Tell which coordinates are locked, when, and at which value.
 *
 * A coordinate keeps the value that it has just before the lock, also where that lies outside its
 * range. Everything that a coupling ties to it stands with it. While one lock holds, another one
 * on the same coordinate keeps the value that is there.
 *
 * A lock with a predicate holds only in the seconds in which that is known to be true.
 *
 * It lays nothing. The answer names what nothing else may move in these seconds.
 *
 * @param settled The movement that is played, settled up to the begin of every lock that is asked
 *   for. Never one of which a single pose is known, since a later knot would move the value.
 */
export function holdLocks(
  { staging, schedule, opened }: Pick<ITimed, "staging" | "schedule" | "opened">,
  settled: readonly IAutoMovieResolvedPieces[],
): readonly ILocked[] {
  const asked = staging.statements.flatMap((resolved, statement) => {
    if (resolved.statement.type !== "lock") return [];
    const whole: IAutoMovieMotionInterval = statementInterval(
      staging,
      schedule.seconds,
      statement,
    );
    const times: readonly IAutoMovieMotionInterval[] = resolved.statement.while === undefined
      ? [whole]
      : (opened.get(statement) ?? []);
    // The remaining references are read by the predicate alone.
    const named = resolved.coordinates.slice(0, resolved.statement.coordinates.length);
    const bodies: ReadonlySet<number> = new Set(named.map(({ body }) => body));
    return [...bodies].flatMap((body) => {
      const { from, to } = staging.bodies[body]!;
      const coordinates: readonly number[] = named.filter((
        use,
      ) => use.body === body).flatMap(
        (use) => Array.from(use.coordinates),
      );
      return times.flatMap((time) => {
        const start: number = Math.max(
          whole.start,
          time.start,
          schedule.seconds[from]!,
        );
        const end: number = Math.min(whole.end, time.end, schedule.seconds[to]!);
        return start < end
          ? [{ statement, body, coordinates, interval: { start, end } }]
          : [];
      });
    });
  });
  asked.sort(
    (a, b) => a.interval.start - b.interval.start || a.statement - b.statement || a.body - b.body,
  );

  const locked: ILocked[] = [];
  for (const { statement, body, coordinates, interval } of asked) {
    const pieces: IAutoMovieResolvedPieces | null = findPieces(
      settled,
      body,
      interval.start,
      "left",
    );
    // The step of this body has not come yet, so nobody knows its values.
    if (pieces === null) continue;
    const { start } = interval;
    const values: Float64Array = pieces.still.slice();
    const rates: Float64Array = new Float64Array(values.length);
    // A body that begins together with the lock has its values on the right side alone.
    const side: "left" | "right" = pieces.interval.start < start
      ? "left"
      : "right";
    pieces.coordinates.forEach((
      curve: IAutoMovieStagedCurve | null,
      coordinate: number,
    ): void => {
      if (curve !== null)
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, start, side, values, rates, coordinate);
    });
    const { rig } = staging.bodies[body]!;
    // What an earlier lock holds here counts for the couplings and for the value.
    const earlier: ReadonlyMap<number, ILocked> = new Map(
      locked.filter((one) => one.body === body && one.interval.start <= start && start <= one.interval.end).map(
        (one) => [one.coordinate, one],
      ),
    );
    earlier.forEach((one, coordinate): void => {
      values[coordinate] = one.value;
      rates[coordinate] = 0;
    });
    const held: readonly number[] = [...earlier.values()].filter((one) => start < one.interval.end).map(
      ({ coordinate }) => coordinate,
    );
    for (
      const coordinate of
      [...tiedToLocked(rig, [...coordinates, ...held], values, staging.staging.tolerance)].sort(
        (a, b) => a - b,
      )
    ) {
      if (held.includes(coordinate) && !coordinates.includes(coordinate))
        continue;
      locked.push({
        statement,
        body,
        coordinate,
        interval,
        value: values[coordinate]!,
        rate: rates[coordinate]!,
      });
    }
  }
  return locked;
}
