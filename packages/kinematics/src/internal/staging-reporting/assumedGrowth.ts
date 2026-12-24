import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieStagingAssumedOpen,
  IAutoMovieStagingReportCorrection,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { statementInterval } from "../motion-measuring/statementInterval";
import { keyedCoordinates } from "./keyedCoordinates";
import { statedRates } from "./statedRates";

/**
 * Tell whether a base was corrected although neither it nor the rig says how fast such a
 * correction may grow.
 *
 * A coordinate tells it by its whole range together with a limit of its speed or acceleration.
 * Without stated ones all coordinates count that a wish may move.
 */
export function assumedGrowth(
  { motion, schedule, staging }: IMeasureContext,
  number: number,
  reads: IAutoMovieResolvedReads,
  corrections: readonly IAutoMovieStagingReportCorrection[],
): readonly IAutoMovieStagingAssumedOpen[] {
  const resolved = staging.statements[number]!;
  const { statement } = resolved;
  if (statement.type !== "base" || statement.correction?.fade !== undefined)
    return [];
  const during: IAutoMovieMotionInterval | null = statementInterval(
    resolved,
    schedule.seconds,
    motion.interval.end,
  );
  const own: number = resolved.bodies[0]!;
  const { id, rig } = staging.bodies[own]!;
  if (
    during === null ||
    !corrections.some(({ body, interval }) => body === id && interval.start < during.end && interval.end > during.start)
  )
    return [];

  const named: number = statement.keys.reduce(
    (sum, { values }) => sum + values.length,
    0,
  );
  const by: number | undefined = statement.correction?.by?.length;
  const free: readonly number[] = by === undefined
    ? [
        ...keyedCoordinates(resolved),
        ...reads.statements.flatMap(({ may }) => may.filter(({ body }) => body === own).flatMap((
          { coordinates },
        ) => [...coordinates])),
      ]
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
