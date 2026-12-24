import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponentStatement,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { statementInterval } from "../motion-measuring/statementInterval";
import { statementBodies } from "./statementBodies";

/**
 * The manners that move the time or the place of a statement within an interval.
 *
 * A statement is judged as it was declared, so what such a manner takes from it is a miss, and
 * the manner is its cause. One that names no statements bears on all that its body takes
 * part in.
 */
export function findShifts(
  { motion, schedule, staging }: IMeasureContext,
  number: number,
  { start, end }: IAutoMovieMotionInterval,
): readonly IAutoMovieStagingOpponentStatement[] {
  const named: readonly number[] = statementBodies(staging.statements[number]!);
  const shifts = (
    { bodies, statement, statements, ...one }: IAutoMovieResolvedStatement,
  ): boolean => {
    if (statement.type !== "manner" || statement.shift === undefined)
      return false;
    const { place, time } = statement.shift;
    if (
      ![time, place?.x, place?.y, place?.z].some((by) => by !== undefined && by !== 0)
    )
      return false;
    if (
      statement.of === undefined ? !named.includes(bodies[0]!) : !statements.includes(number)
    )
      return false;
    const during: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule.seconds,
      motion.interval.end,
    );
    return during !== null && during.start <= end && during.end >= start;
  };
  return staging.statements.filter(shifts).map(({ address }) => ({
    type: "statement",
    statement: address,
  }));
}
