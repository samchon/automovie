import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingOpponentStatement,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { statementBodies } from "./statementBodies";

/**
 * Index the manners that move the time or the place of a statement within an interval.
 *
 * A statement is judged as it was declared, so what such a manner takes from it is a miss, and
 * the manner is its cause. One that names no statements bears on all that its body takes
 * part in.
 */
export function prepareShifts(
  { schedule, staging }: IMeasureContext,
): (number: number, interval: IAutoMovieMotionInterval) => readonly IAutoMovieStagingOpponentStatement[] {
  const byBody: number[][] = [];
  const byStatement: number[][] = [];
  const times = new Map<number, IAutoMovieMotionInterval>();
  let ready: boolean = false;
  return (number, { start, end }) => {
    if (!ready) {
      ready = true;
      staging.statements.forEach((one: IAutoMovieResolvedStatement, index) => {
        const { statement } = one;
        if (statement.type !== "manner" || statement.shift === undefined) return;
        const { place, time } = statement.shift;
        if (![time, place?.x, place?.y, place?.z].some((by) => by !== undefined && by !== 0))
          return;
        const during = statementInterval(one, schedule);
        if (!during) return;
        times.set(index, during);
        if (statement.of === undefined) (byBody[one.bodies[0]!] ??= []).push(index);
        else for (const target of one.statements) (byStatement[target] ??= []).push(index);
      });
    }
    const candidates = new Set(byStatement[number] ?? []);
    if (byBody.length)
      for (const body of statementBodies(staging.statements[number]!))
        for (const index of byBody[body] ?? []) candidates.add(index);
    return [...candidates].sort((a, b) => a - b).flatMap((index) => {
      const during = times.get(index)!;
      return during.start <= end && during.end >= start
        ? [{ type: "statement" as const, statement: staging.statements[index]!.address }]
        : [];
    });
  };
}
