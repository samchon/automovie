import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { partsOfStatement } from "../staging-reading/partsOfStatement";

/**
 * The seconds in which a statement is in force, one time for each part that its exclusions leave.
 * One that never begins has none.
 */
export function activeTimes(
  { schedule, staging }: Pick<IMeasureContext, "schedule" | "staging">,
  statement: number,
): readonly IAutoMovieMotionInterval[] {
  return partsOfStatement(staging.statements, statement).flatMap(
    (part): readonly IAutoMovieMotionInterval[] => {
      const resolved: IAutoMovieResolvedStatement = staging.statements[part]!;
      // One that turned out to have no time is played as an instant and was never in force.
      const during: IAutoMovieMotionInterval | null = resolved.statement.type === "instant"
        ? null
        : statementInterval(resolved, schedule);
      return during ? [during] : [];
    },
  );
}
