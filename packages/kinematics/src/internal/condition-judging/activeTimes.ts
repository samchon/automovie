import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { statementInterval } from "../motion-measuring/statementInterval";

/** The seconds in which a statement is in force. One that never begins has none. */
export function activeTimes(
  { motion, schedule, staging }: IMeasureContext,
  statement: number,
): readonly IAutoMovieMotionInterval[] {
  const during: IAutoMovieMotionInterval | null = statementInterval(
    staging.statements[statement]!,
    schedule.seconds,
    motion.interval.end,
  );
  return during ? [during] : [];
}
