import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { liveBodiesOfFrame } from "../frame-owners/liveBodiesOfFrame";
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
  let intervalIndex: {
    readonly starts: Float64Array;
    readonly ends: Float64Array;
    readonly maxEnds: Float64Array;
    readonly numbers: Int32Array;
    readonly keyStatements: ReadonlyMap<number, ReturnType<typeof prepareKeyed>>;
  } | null = null;

  function keys(resolved: IAutoMovieResolvedStatement): ReturnType<typeof prepareKeyed> {
    let row: ReturnType<typeof prepareKeyed> | undefined = rows.get(resolved);
    if (row === undefined) {
      row = prepareKeyed(resolved, seconds);
      rows.set(resolved, row);
    }
    return row;
  }

  function ensureIndex(): NonNullable<typeof intervalIndex> {
    if (intervalIndex !== null) return intervalIndex;
    const intervals: { readonly start: number; readonly end: number; readonly number: number }[] = [];
    const keyStatements = new Map<number, ReturnType<typeof prepareKeyed>>();
    for (let number: number = 0; number < staging.statements.length; ++number) {
      const resolved = staging.statements[number]!;
      const { type } = resolved.statement;
      if (type === "keys") {
        const row = keys(resolved);
        if (row.first <= row.last) {
          intervals.push({ start: row.first, end: row.last, number });
          keyStatements.set(number, row);
        }
      } else if (type === "relation" || type === "coupling" || type === "goal" || type === "path") {
        const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
        if (start <= end) intervals.push({ start, end, number });
      }
    }
    intervals.sort((a, b) => (a.start !== b.start ? a.start - b.start : a.number - b.number));
    const count: number = intervals.length;
    const starts = new Float64Array(count);
    const ends = new Float64Array(count);
    const maxEnds = new Float64Array(count);
    const numbers = new Int32Array(count);
    let bestEnd: number = -Infinity;
    for (let i: number = 0; i < count; ++i) {
      const one = intervals[i]!;
      starts[i] = one.start;
      ends[i] = one.end;
      if (one.end > bestEnd) bestEnd = one.end;
      maxEnds[i] = bestEnd;
      numbers[i] = one.number;
    }
    intervalIndex = { starts, ends, maxEnds, numbers, keyStatements };
    return intervalIndex;
  }

  function at(second: number): Int32Array {
    const { starts, ends, maxEnds, numbers, keyStatements } = ensureIndex();
    const active: number[] = [];
    let candidates: number[] | undefined;
    // Binary search last interval with start <= second, then walk backward while maxEnd >= second.
    let lo: number = 0;
    let hi: number = starts.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >> 1;
      if (starts[mid]! <= second) lo = mid + 1;
      else hi = mid;
    }
    for (let i: number = lo - 1; i >= 0 && maxEnds[i]! >= second; --i) {
      if (ends[i]! < second) continue;
      const number: number = numbers[i]!;
      if (keyStatements.size && keyStatements.has(number))
        (candidates ??= []).push(number);
      else active.push(number);
    }
    // A contact solve must still follow the pace of a joint it moves.
    // A key on another joint alone does not open that joint in the gap.
    let held: Set<number> | undefined;
    if (candidates)
      for (const number of active) {
        const resolved = staging.statements[number]!;
        if (resolved.statement.type !== "relation") continue;
        for (const frame of resolved.frames)
          for (const body of liveBodiesOfFrame(frame, seconds, second, true))
            (held ??= new Set()).add(body);
      }
    if (candidates)
      for (const number of candidates)
        if (keyStatements.get(number)!.has(second, held?.has(staging.statements[number]!.bodies[0]!)))
          active.push(number);
    if (active.length > 1) active.sort((a, b) => a - b);
    return Int32Array.from(active);
  }

  return { staging, seconds, keys, at };
}
