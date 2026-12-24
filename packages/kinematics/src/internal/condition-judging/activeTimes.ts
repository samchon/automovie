import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";

/** The seconds in which a statement is in force. One that never begins has none. */
export function activeTimes(
  { schedule, staging }: IMeasureContext,
  statement: number,
): readonly IAutoMovieMotionInterval[] {
  const during: IAutoMovieMotionInterval | null = statementInterval(
    staging.statements[statement]!,
    schedule,
  );
  return during ? [during] : [];
}
