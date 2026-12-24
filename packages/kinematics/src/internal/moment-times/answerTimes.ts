import type { IAutoMovieResolvedDuration, IAutoMovieResolvedSchedule } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentSolution } from "./IMomentSolution";
import { hurriedRows } from "./hurriedRows";

/**
 * The seconds of the last plan with what gave way in it.
 *
 * A duration that could no longer be kept because its moment was due before an event is
 * a miss as well, counted from its wish or else from its greatest time. A moment inside
 * a statement that was called off before it does not come when the staging ends first.
 */
export function answerTimes(
  { durations, tolerance }: AutoMovieKinematicsMomentTimes.IProps,
  { inner }: IMomentPlan,
  { seconds, rows, late }: IMomentSolution,
): AutoMovieKinematicsMomentTimes.ITimes {
  const missed: IAutoMovieResolvedSchedule.IMiss[] = [];
  for (const { duration, from, to, layer, wish } of rows) {
    if (layer !== 1 && !late.has(duration)) continue;
    const { most }: IAutoMovieResolvedDuration = durations[duration];
    const by: number = seconds[to] - seconds[from] - (layer === 1 ? wish : most);
    if (Math.abs(by) > tolerance) missed.push({ duration, by });
  }
  return {
    seconds: seconds.map((second: number, moment: number): number =>
      inner.has(moment) && second > seconds[1] + tolerance ? Number.NaN : second),
    missed,
    hurried: hurriedRows(rows.filter(({ duration }: IMomentRow): boolean => !late.has(duration)), seconds, tolerance),
  };
}
