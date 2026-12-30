import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { IKeyedRun } from "./IKeyedRun";
import { jointRows } from "./jointRows";
import { prepareKeyed } from "./prepareKeyed";

/**
 * Tell when the pace of which keys leads one coordinate.
 *
 * A pace leads from one key to the next one that names the coordinate too. Of two rows of
 * keys over one time the stronger leads, and among equal ones the first that is stated. The
 * keys of the other one are still wanted at their seconds.
 *
 * Index only bodies with a requested freedom. The cut rate and the run
 * boundaries then use the same row on this schedule.
 */
export function keyedRuns(
  timed: Pick<ITimed, "staging" | "schedule" | "jointIndex">,
): {
  runs(body: number, coordinate: number, taken: readonly IAutoMovieMotionInterval[]): readonly IKeyedRun[];
  rate(statement: number, coordinate: number, second: number): number | null;
} {
  const { staging, schedule } = timed;
  const rows = jointRows(timed).keys;
  const prepared = new Map<number, ReturnType<typeof prepareKeyed>>();
  const indexed = new Map<number, Map<number, IRow[]>>();
  function index(body: number, group: number[]): Map<number, IRow[]> {
    const axes = new Map<number, IRow[]>();
    const ordered = [...group].sort((a, b) => staging.statements[a]!.rank! - staging.statements[b]!.rank! || a - b);
    for (const statement of ordered) {
      const row = prepareKeyed(staging.statements[statement]!, schedule.seconds);
      prepared.set(statement, row);
      for (const { moment, use } of row.keys) {
        const second: number = schedule.seconds[moment]!;
        if (second === Infinity) continue;
        for (const coordinate of use.coordinates) {
          let list: IRow[] | undefined = axes.get(coordinate);
          if (!list) axes.set(coordinate, (list = []));
          const last: IRow | undefined = list.at(-1);
          if (last?.statement === statement) last.seconds.push(second);
          else list.push({ statement, seconds: [second] });
        }
      }
    }
    indexed.set(body, axes);
    return axes;
  }
  return {
    runs(body, coordinate, taken) {
      const group: number[] | undefined = rows.get(body);
      if (!group) return [];
      const axes = indexed.get(body) ?? index(body, group);
      const own = axes.get(coordinate);
      return own ? leadingRuns(own, taken) : [];
    },
    rate(statement, coordinate, second) {
      return prepared.get(statement)!.read(second, "measure").get(coordinate)?.rate ?? null;
    },
  };
}

interface IRow {
  readonly statement: number;
  readonly seconds: number[];
}

function leadingRuns(
  rows: readonly IRow[],
  taken: readonly IAutoMovieMotionInterval[],
): readonly IKeyedRun[] {
  const runs: IKeyedRun[] = [];
  const stronger: IAutoMovieMotionInterval[] = [...taken];
  for (const { statement, seconds } of rows) {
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
