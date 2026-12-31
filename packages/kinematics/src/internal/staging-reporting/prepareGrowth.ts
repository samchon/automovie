import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieStagingAssumedOpen,
  IAutoMovieStagingReportCorrection,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { keyedCoordinates } from "./keyedCoordinates";
import { statedRates } from "./statedRates";

/** Index the possible sources of correction growth for one report. */
export function prepareGrowth(
  context: IMeasureContext,
  reads: IAutoMovieResolvedReads,
  corrections: readonly IAutoMovieStagingReportCorrection[],
): (number: number) => readonly IAutoMovieStagingAssumedOpen[] {
  let changed: Map<string, IAutoMovieMotionInterval[]> | undefined;
  let moving: Set<number>[] | undefined;
  return (number) => {
    const resolved = context.staging.statements[number]!;
    if (resolved.statement.type !== "base" || resolved.statement.correction?.fade !== undefined ||
        !corrections.length) return [];
    if (!changed) {
      changed = new Map();
      for (const { body, interval } of corrections) {
        const list = changed.get(body);
        if (list) list.push(interval);
        else changed.set(body, [interval]);
      }
    }
    const own = resolved.bodies[0]!;
    const intervals = changed.get(context.staging.bodies[own]!.id);
    if (!intervals) return [];
    if (!moving && resolved.statement.correction?.by === undefined) {
      moving = [];
      for (const { may } of reads.statements)
        for (const { body, coordinates } of may) {
          moving[body] ??= new Set<number>();
          const list = moving[body];
          for (const coordinate of coordinates) list.add(coordinate);
        }
    }
    return assumedGrowth(context, number, moving?.[own] ?? [], intervals);
  };
}

/**
 * Tell whether a base was corrected although neither it nor the rig says how fast such a
 * correction may grow.
 *
 * A coordinate tells it by its whole range together with a limit of its speed or acceleration.
 * Without stated ones all coordinates count that a wish may move.
 */
function assumedGrowth(
  { schedule, staging }: IMeasureContext,
  number: number,
  moving: Iterable<number>,
  corrections: readonly IAutoMovieMotionInterval[],
): readonly IAutoMovieStagingAssumedOpen[] {
  const resolved = staging.statements[number]!;
  const { statement } = resolved;
  if (statement.type !== "base" || statement.correction?.fade !== undefined)
    return [];
  const during: IAutoMovieMotionInterval | null = statementInterval(
    resolved,
    schedule,
  );
  const own: number = resolved.bodies[0]!;
  const { rig } = staging.bodies[own]!;
  if (
    during === null ||
    !corrections.some((interval) => interval.start < during.end && interval.end > during.start)
  )
    return [];

  const named: number = statement.keys.reduce(
    (sum, { values }) => sum + values.length,
    0,
  );
  const by: number | undefined = statement.correction?.by?.length;
  const free: readonly number[] = by === undefined
    ? [...keyedCoordinates(resolved), ...moving]
    : resolved.coordinates.slice(named, named + by).flatMap(
        ({ coordinates }) => [...coordinates],
      );
  const tells = (coordinate: number): boolean => {
    const { least, most } = rig.coordinates[coordinate]!;
    const { acceleration, speed } = statedRates(rig, coordinate);
    return most - least < Infinity &&
      (speed !== undefined ||
      acceleration !== undefined);
  };
  return free.some(tells) ? [] : [{ type: "growth" }];
}
