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
  let next: number = until;
  for (
    const statement of
    new Set([root, ...coordinates].flatMap((all) => Array.from(all)))
  ) {
    const own = staging.statements[statement]!;
    const interval: IAutoMovieMotionInterval | null = statementInterval(
      own,
      schedule,
    );
    if (interval === null) continue;
    const { start, end } = interval;
    const named: readonly number[] = Array.from(
      own.moments,
      (moment) => schedule.seconds[moment] ?? Infinity,
    );
    for (const at of [start, end, ...named.filter((one) => one < end)])
      if (second < at && at < next) next = at;
  }
  return next;
}
