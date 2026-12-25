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
  const rows: readonly number[] = [...staging.statements.keys()]
    .filter((number) => staging.statements[number]!.statement.type === "keys" && staging.statements[number]!.bodies[0] === body)
    .sort((a, b) => staging.statements[a]!.rank! - staging.statements[b]!.rank! || a - b);
  for (const statement of rows) {
    const seconds: readonly number[] = listKeys(staging.statements[statement]!)
      .filter(({ use }) => use.coordinates.includes(coordinate))
      .map(({ moment }) => schedule.seconds[moment]!)
      .filter((second) => !Number.isNaN(second));
    const stronger: readonly IAutoMovieMotionInterval[] = [
      ...taken,
      ...runs.map(({ interval }) => interval),
    ];
    let last: IKeyedRun | null = null;
    for (let next: number = 1; next < seconds.length; ++next) {
      const interval: IAutoMovieMotionInterval = {
        start: seconds[next - 1]!,
        end: seconds[next]!,
      };
      if (
        interval.end <= interval.start ||
        stronger.some((one) => overlapInTime(one, interval))
      )
        continue;
      if (last !== null && last.interval.end === interval.start) runs.pop();
      last = {
        statement,
        interval: last !== null && last.interval.end === interval.start ? { start: last.interval.start, end: interval.end } : interval,
      };
      runs.push(last);
    }
  }
  return runs;
}
