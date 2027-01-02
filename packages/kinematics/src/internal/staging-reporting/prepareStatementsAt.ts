import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IStatementTime } from "./IStatementTime";
import { prepareAssumptionReads } from "./prepareAssumptionReads";

/** Prepare to tell which statements hold at a second, with both of their edges, in the order of the staging. */
export function prepareStatementsAt(
  { schedule, staging }: Pick<IMeasureContext, "schedule" | "staging">,
): ((second: number) => readonly IStatementTime[]) & ReturnType<typeof prepareAssumptionReads> {
  let ordered: readonly IStatementTime[] | undefined;
  const inStartOrder = (): readonly IStatementTime[] => {
    ordered ??= staging.statements.flatMap((resolved, number) => {
      const interval: IAutoMovieMotionInterval | null = statementInterval(resolved, schedule);
      return interval === null ? [] : [{ number, resolved, interval }];
    }).sort((a, b) => a.interval.start - b.interval.start);
    return ordered;
  };
  let read: ((at: number) => readonly IStatementTime[]) | undefined;
  let previous: number | undefined;
  let active: readonly IStatementTime[] = [];
  const statementsAt = (second: number): readonly IStatementTime[] => {
    if (!Object.is(previous, second)) {
      read ??= prepare();
      active = read(second);
      previous = second;
    }
    return active;
  };
  return Object.assign(statementsAt, prepareAssumptionReads(inStartOrder, staging, schedule.seconds));

  // In start order a whole subtree can be skipped if it starts later
  // or if even its last end is earlier. Keep one set of intervals, even
  // for a sequence of different starts that all have the same end.
  function prepare(): (at: number) => readonly IStatementTime[] {
    const all: readonly IStatementTime[] = inStartOrder();
    const last = new Float64Array(all.length);
    if (all.length > 0) {
      const buildStack: { readonly begin: number; readonly end: number; expanded: boolean }[] = [
        { begin: 0, end: all.length, expanded: false },
      ];
      while (buildStack.length > 0) {
        const frame = buildStack[buildStack.length - 1]!;
        const middle: number = (frame.begin + frame.end) >>> 1;
        if (!frame.expanded) {
          frame.expanded = true;
          if (middle + 1 < frame.end)
            buildStack.push({ begin: middle + 1, end: frame.end, expanded: false });
          if (frame.begin < middle)
            buildStack.push({ begin: frame.begin, end: middle, expanded: false });
        } else {
          buildStack.pop();
          const leftMax: number =
            frame.begin < middle ? last[(frame.begin + middle) >>> 1]! : -Infinity;
          const rightMax: number =
            middle + 1 < frame.end ? last[(middle + 1 + frame.end) >>> 1]! : -Infinity;
          last[middle] = Math.max(all[middle]!.interval.end, leftMax, rightMax);
        }
      }
    }
    return (at) => {
      const found: IStatementTime[] = [];
      if (all.length === 0) return found;
      const stack: number[] = [0, all.length];
      while (stack.length > 0) {
        const end: number = stack.pop()!;
        const begin: number = stack.pop()!;
        if (begin >= end || all[begin]!.interval.start > at) continue;
        const middle: number = (begin + end) >>> 1;
        if (last[middle]! < at) continue;
        const one = all[middle]!;
        if (one.interval.start <= at && at <= one.interval.end) found.push(one);
        if (middle + 1 < end) stack.push(middle + 1, end);
        if (begin < middle) stack.push(begin, middle);
      }
      return found.sort((a, b) => a.number - b.number);
    };
  }
}
