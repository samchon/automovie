import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IStatementTime } from "./IStatementTime";

/** The statements that hold at a second, with both of their edges, in the order of the staging. */
export function statementsAt(
  { schedule, staging }: IMeasureContext,
  second: number,
): readonly IStatementTime[] {
  return staging.statements.flatMap((resolved, number) => {
    const interval: IAutoMovieMotionInterval | null = statementInterval(
      resolved,
      schedule,
    );
    return interval !== null && interval.start <= second && second <= interval.end
      ? [{ number, resolved, interval }]
      : [];
  });
}
