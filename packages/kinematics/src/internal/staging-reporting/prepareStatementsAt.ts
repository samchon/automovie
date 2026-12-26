import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IStatementTime } from "./IStatementTime";

/** Prepare to tell which statements hold at a second, with both of their edges, in the order of the staging. */
export function prepareStatementsAt(
  { schedule, staging }: Pick<IMeasureContext, "schedule" | "staging">,
): (second: number) => readonly IStatementTime[] {
  const all: readonly IStatementTime[] = staging.statements.flatMap((resolved, number) => {
    const interval: IAutoMovieMotionInterval | null = statementInterval(resolved, schedule);
    return interval === null ? [] : [{ number, resolved, interval }];
  });
  // Many statements begin together, so a second is asked for again and again.
  const known: Map<number, readonly IStatementTime[]> = new Map();
  return (second) => {
    let found: readonly IStatementTime[] | undefined = known.get(second);
    if (found === undefined) {
      found = all.filter(({ interval }) => interval.start <= second && second <= interval.end);
      known.set(second, found);
    }
    return found;
  };
}
