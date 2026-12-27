import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { prepareKeyed } from "../joint-keeping/prepareKeyed";
import { statementInterval } from "../schedule-setting/statementInterval";

/** Share each row of keys across the questions of one fixed schedule. */
export function prepareActivity(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
): {
  readonly staging: IAutoMovieResolvedStaging;
  readonly seconds: Float64Array;
  keys(resolved: IAutoMovieResolvedStatement): ReturnType<typeof prepareKeyed>;
  at(second: number): Int32Array;
} {
  const rows: Map<IAutoMovieResolvedStatement, ReturnType<typeof prepareKeyed>> = new Map();
  function keys(resolved: IAutoMovieResolvedStatement): ReturnType<typeof prepareKeyed> {
    let row: ReturnType<typeof prepareKeyed> | undefined = rows.get(resolved);
    if (row === undefined) {
      row = prepareKeyed(resolved, seconds);
      rows.set(resolved, row);
    }
    return row;
  }

  function at(second: number): Int32Array {
    const active: number[] = [];
    for (const [number, resolved] of staging.statements.entries()) {
      const { type } = resolved.statement;
      if (type === "keys") {
        if (keys(resolved).has(second)) active.push(number);
      } else if (type === "relation" || type === "coupling" || type === "goal" || type === "path") {
        const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
        if (start <= second && second <= end) active.push(number);
      }
    }
    return Int32Array.from(active);
  }

  return { staging, seconds, keys, at };
}
