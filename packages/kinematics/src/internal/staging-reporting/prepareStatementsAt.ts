import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IStatementTime } from "./IStatementTime";

/** Prepare to tell which statements hold at a second, with both of their edges, in the order of the staging. */
export function prepareStatementsAt(
  { schedule, staging }: Pick<IMeasureContext, "schedule" | "staging">,
): (second: number) => readonly IStatementTime[] {
  let read: ((at: number) => readonly IStatementTime[]) | undefined;
  let previous: number | undefined;
  let active: readonly IStatementTime[] = [];
  return (second) => {
    if (!Object.is(previous, second)) {
      read ??= prepare();
      active = read(second);
      previous = second;
    }
    return active;
  };

  // In start order a whole subtree can be skipped if it starts later
  // or if even its last end is earlier. Keep one set of intervals, even
  // for a sequence of different starts that all have the same end.
  function prepare(): (at: number) => readonly IStatementTime[] {
    const all = staging.statements.flatMap((resolved, number) => {
      const interval: IAutoMovieMotionInterval | null = statementInterval(resolved, schedule);
      return interval === null ? [] : [{ number, resolved, interval }];
    }).sort((a, b) => a.interval.start - b.interval.start);
    const last = new Float64Array(all.length);
    function build(begin: number, end: number): number {
      if (begin === end) return -Infinity;
      const middle = (begin + end) >>> 1;
      const latest = Math.max(
        all[middle]!.interval.end,
        build(begin, middle),
        build(middle + 1, end),
      );
      last[middle] = latest;
      return latest;
    }
    build(0, all.length);
    return (at) => {
      const found: IStatementTime[] = [];
      function visit(begin: number, end: number): void {
        if (begin === end || all[begin]!.interval.start > at) return;
        const middle = (begin + end) >>> 1;
        if (last[middle]! < at) return;
        visit(begin, middle);
        const one = all[middle]!;
        if (one.interval.start <= at && at <= one.interval.end) found.push(one);
        visit(middle + 1, end);
      }
      visit(0, all.length);
      return found.sort((a, b) => a.number - b.number);
    };
  }
}
