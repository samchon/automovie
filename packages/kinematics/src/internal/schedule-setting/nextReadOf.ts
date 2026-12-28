import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * The next second behind another one at which a statement reads something of a body, at most `until`.
 *
 * One that is called off reads nothing behind that, and one that does not happen reads nothing at all.
 */
export function nextReadOf(
  { staging, reads, schedule }: Pick<ITimed, "staging" | "reads" | "schedule">,
  body: number,
  second: number,
  until: number,
): number {
  const { root, coordinates } = reads.bodies[body]!;
  const { seconds } = schedule;
  let next: number = until;
  const seen: Set<number> = new Set();
  const visit = (statement: number): void => {
    if (seen.has(statement)) return;
    seen.add(statement);
    const own = staging.statements[statement]!;
    const interval: IAutoMovieMotionInterval | null = statementInterval(
      own,
      schedule,
    );
    if (interval === null) return;
    const { start, end } = interval;
    if (second < start && start < next) next = start;
    if (second < end && end < next) next = end;
    for (const moment of own.moments) {
      const at: number = seconds[moment] ?? Infinity;
      if (at < end && second < at && at < next) next = at;
    }
  };
  for (const statement of root) visit(statement);
  for (const list of coordinates)
    for (const statement of list) visit(statement);
  return next;
}
