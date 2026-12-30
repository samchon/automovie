import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";

type Clock = Pick<AutoMovieKinematicsBaseChecking.IProps, "schedule" | "staging">;

/**
 * Compare the clock inputs read by rate allowances, fault joining and mass
 * sampling. A cut can be introduced by an unrelated statement. Matching
 * statements and unchanged curves alone cannot certify these three reads.
 */
export function changedCheckClock(before: Clock, after: Clock) {
  let phases: readonly IAutoMovieMotionInterval[] | undefined;
  let joints: readonly number[] | undefined;
  let masses: readonly number[] | undefined;
  return {
    /** Rate allowance reads the entire length of each overlapping phase. */
    allowance({ start, end }: IAutoMovieMotionInterval): boolean {
      if (before.schedule.phases === after.schedule.phases) return false;
      phases ??= changedPhases(before, after);
      let low = 0;
      let high = phases.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (phases[mid]!.end <= start) low = mid + 1;
        else high = mid;
      }
      return low < phases.length && phases[low]!.start < end;
    },
    /** Test joints separately, then join faults at the current moments. */
    joins(time: IAutoMovieMotionInterval): boolean {
      if (before.schedule === after.schedule) return false;
      joints ??= differences(before, after, false);
      return inside(joints, time);
    },
    /** A mass frame reads every relation's changes, including remote holders. */
    mass(time: IAutoMovieMotionInterval): boolean {
      if (before.schedule === after.schedule && before.staging === after.staging) return false;
      masses ??= differences(before, after, true);
      return inside(masses, time);
    },
  };
}

/** Coalesce the changed portions of the two ordered partitions. */
function changedPhases(before: Clock, after: Clock): readonly IAutoMovieMotionInterval[] {
  const a = before.schedule.phases;
  const b = after.schedule.phases;
  const spans: IAutoMovieMotionInterval[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    const x = a[i]?.interval;
    const y = b[j]?.interval;
    if (x && y && Object.is(x.start, y.start) && Object.is(x.end, y.end)) {
      ++i;
      ++j;
      continue;
    }
    const next = !y || (x && x.start <= y.start) ? a[i++]!.interval : b[j++]!.interval;
    const previous = spans.at(-1);
    if (!previous || previous.end < next.start) spans.push(next);
    else if (previous.end < next.end)
      spans[spans.length - 1] = { start: previous.start, end: next.end };
  }
  return spans;
}

function differences(before: Clock, after: Clock, mass: boolean): readonly number[] {
  const cuts = ({ staging, schedule }: Clock): Set<number> => {
    const set = new Set<number>();
    for (const { interval } of schedule.phases) {
      set.add(interval.start);
      set.add(interval.end);
    }
    if (mass) {
      for (const { statement, moments } of staging.statements)
        if (statement.type === "relation")
          for (const moment of moments) set.add(schedule.seconds[moment]!);
    } else for (const second of schedule.seconds) if (second < Infinity) set.add(second);
    return set;
  };
  const a = cuts(before);
  const b = cuts(after);
  const result: number[] = [];
  for (const second of a) if (!b.has(second)) result.push(second);
  for (const second of b) if (!a.has(second)) result.push(second);
  return result.sort((x, y) => x - y);
}

function inside(cuts: readonly number[], { start, end }: IAutoMovieMotionInterval): boolean {
  let low = 0;
  let high = cuts.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (cuts[mid]! <= start) low = mid + 1;
    else high = mid;
  }
  return low < cuts.length && cuts[low]! < end;
}
