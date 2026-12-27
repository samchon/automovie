import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { IKeyedRun } from "./IKeyedRun";
import { listKeys } from "./listKeys";

/**
 * Tell when the pace of which keys leads one coordinate.
 *
 * A pace leads from one key to the next one that names the coordinate too. Of two rows of
 * keys over one time the stronger leads, and among equal ones the first that is stated. The
 * keys of the other one are still wanted at their seconds.
 *
 * @param taken Times over which bases state the coordinate.
 */
export function keyedRuns(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  body: number,
  coordinate: number,
  taken: readonly IAutoMovieMotionInterval[],
): readonly IKeyedRun[] {
  const runs: IKeyedRun[] = [];
  const rows: number[] = [];
  for (let number: number = 0; number < staging.statements.length; ++number) {
    const st = staging.statements[number]!;
    if (st.statement.type === "keys" && st.bodies[0] === body)
      rows.push(number);
  }
  if (rows.length === 0) return runs;
  rows.sort(
    (a, b) => staging.statements[a]!.rank! - staging.statements[b]!.rank! || a - b,
  );
  const stronger: IAutoMovieMotionInterval[] = [...taken];
  for (let r: number = 0; r < rows.length; ++r) {
    const statement: number = rows[r]!;
    const keys = listKeys(staging.statements[statement]!);
    const seconds: number[] = [];
    for (let i: number = 0; i < keys.length; ++i) {
      const k = keys[i]!;
      if (!k.use.coordinates.includes(coordinate)) continue;
      const sec: number = schedule.seconds[k.moment]!;
      if (sec < Infinity) seconds.push(sec);
    }
    const strongerEnd: number = stronger.length;
    let last: IKeyedRun | null = null;
    for (let next: number = 1; next < seconds.length; ++next) {
      const start: number = seconds[next - 1]!;
      const end: number = seconds[next]!;
      if (end <= start) continue;
      const interval: IAutoMovieMotionInterval = { start, end };
      let overlaps: boolean = false;
      for (let s: number = 0; s < strongerEnd; ++s) {
        if (overlapInTime(stronger[s]!, interval)) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;
      if (last !== null && last.interval.end === start) {
        runs.pop();
        last = { statement, interval: { start: last.interval.start, end } };
      } else {
        last = { statement, interval };
      }
      runs.push(last);
    }
    for (let i: number = stronger.length - taken.length; i < runs.length; ++i)
      stronger.push(runs[i]!.interval);
  }
  return runs;
}
