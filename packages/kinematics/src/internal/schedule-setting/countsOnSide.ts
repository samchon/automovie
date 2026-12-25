import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "./statementInterval";

/**
 * Whether a statement counts just before or just behind a second that belongs to it.
 *
 * What is asked for a single moment is arrived at, so it counts before that moment.
 */
export function countsOnSide(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  statement: number,
  second: number,
  side: AutoMovieCompilerSide,
): boolean {
  const { start, end }: IAutoMovieMotionInterval = statementInterval(
    staging,
    schedule.seconds,
    statement,
  );
  return side === "left" ? start < second || start === end : second < end;
}
