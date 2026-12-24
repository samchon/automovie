import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { statementInterval } from "../motion-measuring/statementInterval";
import type { IStatementTime } from "./IStatementTime";

/** The statements that hold at a second, with both of their edges, in the order of the staging. */
export function statementsAt(
  { motion, schedule, staging }: IMeasureContext,
  second: number,
): readonly IStatementTime[] {
  return staging.statements.flatMap((resolved, number) => {
    const interval: IAutoMovieMotionInterval | null = statementInterval(
      resolved,
      schedule.seconds,
      motion.interval.end,
    );
    return interval !== null && interval.start <= second && second <= interval.end
      ? [{ number, resolved, interval }]
      : [];
  });
}
