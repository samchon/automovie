import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedSchedule,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentSolution } from "./IMomentSolution";
import { hurriedRows } from "./hurriedRows";

/**
 * The seconds of a plan with what gave way in it.
 *
 * A duration that could no longer be kept because its moment was due before an event is
 * a miss as well, counted from its wish or else from its greatest time. A moment inside
 * a statement that was called off before it does not come when the staging ends first.
 */
export function answerTimes(
  { durations, tolerance }: AutoMovieKinematicsMomentTimes.IProps,
  { inner, passed }: IMomentPlan,
  { seconds, rows, late, given, wishes }: IMomentSolution,
): AutoMovieKinematicsMomentTimes.IPlan {
  const missed: IAutoMovieResolvedSchedule.IMiss[] = [];
  const unmet: Set<number> = new Set(
    given.map(({ duration }): number => duration).filter(
      (duration: number): boolean => duration >= 0,
    ),
  );
  for (const { duration, from, to, layer, wish } of rows) {
    const { least, most }: IAutoMovieResolvedDuration = durations[duration];
    const lasts: number = seconds[to] - seconds[from];
    const isShort: boolean = passed.has(duration) && lasts < least - tolerance;
    if (
      isShort ||
      ((late.has(duration) ||
      passed.has(duration)) &&
      lasts > most + tolerance)
    )
      unmet.add(duration);
    if (layer !== 1 && !late.has(duration)) continue;
    const by: number = lasts - (layer === 1 ? wish : most);
    if (Math.abs(by) > tolerance) missed.push({ duration, by });
  }
  // A limit that another bound excludes is no hardest effort. It is exceeded, and that is told.
  const left: ReadonlySet<number> = new Set([...late, ...unmet]);
  return {
    seconds: seconds.map((second: number, moment: number): number =>
      inner.has(moment) && second > seconds[1] + tolerance ? Number.NaN : second,
    ),
    missed,
    hurried: hurriedRows(
      rows.filter(({ duration }: IMomentRow): boolean => !left.has(duration)),
      seconds,
      tolerance,
    ),
    unmet: Int32Array.from(unmet).sort((a: number, b: number): number => a - b),
    curved: Array.from(
      wishes,
      ([duration, wanted]): AutoMovieKinematicsMomentTimes.IWanted => ({
        duration,
        seconds: wanted,
      }),
    ),
  };
}
