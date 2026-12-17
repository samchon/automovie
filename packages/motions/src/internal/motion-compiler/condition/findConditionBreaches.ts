import { AutoMovieCoreMath } from "@automovie/core";

import { CONDITION_EDGE } from "./CONDITION_EDGE";
import type { IMotionConditionSpan } from "./IMotionConditionSpan";

/**
 * Find every stretch in which a continuous reading is positive.
 *
 * The reading is taken at the given seconds. A change of sign between two of
 * them is an event, solved inside its step, as `find_active_events` and
 * `solve_event_equation` of SciPy do, `scipy/integrate/_ivp/ivp.py` at commit
 * e29dcb65a2040f04819b426a04b60d44a8f69c04 (BSD-3-Clause, Copyright (c)
 * 2001-2002 Enthought, Inc. 2003, SciPy Developers).
 *
 * SciPy states that it misses two events in one step. A greatest reading that
 * is not positive is therefore searched on both its sides by Core's
 * `bracketedMinimum` (Brent), which finds a stretch shorter than a step, such as
 * a fast pass. Two things stay unseen: a second peak inside one step, and a
 * peak between readings that are otherwise level.
 *
 * @param excess The reading less its bound: positive where it breaks it.
 * @param times Seconds in order, from the first judged to the last.
 * @param readings The reading at `times` when the caller has it.
 * @returns The stretches in time order.
 */
export function findConditionBreaches(
  excess: (t: number) => number,
  times: readonly number[],
  readings: readonly number[] = times.map(excess),
): IMotionConditionSpan[] {
  const found: IMotionConditionSpan[] = [];
  const last: number = times.length - 1;
  let k: number = 0;
  while (k <= last) {
    if (readings[k]! > 0) {
      let end: number = k;
      let worst: number = k;
      while (end < last && readings[end + 1]! > 0) {
        ++end;
        if (readings[end]! > readings[worst]!) worst = end;
      }
      const from: number =
        k === 0 ? times[0]! : enter(times[k - 1]!, times[k]!);
      const to: number =
        end === last ? times[last]! : leave(times[end]!, times[end + 1]!);
      found.push({
        from,
        to,
        seconds: peak(
          Math.max(from, times[Math.max(0, worst - 1)]!),
          Math.min(to, times[Math.min(last, worst + 1)]!),
          times[worst]!,
          readings[worst]!,
        ).at,
      });
      k = end + 1;
      continue;
    }
    // A level run is searched once, at its first second.
    if (
      (k !== 0 && readings[k]! <= readings[k - 1]!) ||
      (k !== last && readings[k]! < readings[k + 1]!)
    ) {
      ++k;
      continue;
    }
    const before: number = times[Math.max(0, k - 1)]!;
    const after: number = times[Math.min(last, k + 1)]!;
    const top: AutoMovieCoreMath.IBracketedMinimumResult = peak(
      before,
      after,
      times[k]!,
      readings[k]!,
    );
    if (top.value <= 0) {
      ++k;
      continue;
    }
    const span: IMotionConditionSpan = {
      from: enter(before, top.at),
      to: leave(top.at, after),
      seconds: top.at,
    };
    found.push(span);
    while (k <= last && times[k]! <= span.to) ++k;
  }
  return found;

  function past(value: number): boolean {
    return value > 0;
  }

  function enter(held: number, broken: number): number {
    return AutoMovieCoreMath.bracketedCrossing({
      f: excess,
      past,
      low: held,
      high: broken,
      tolerance: CONDITION_EDGE,
    }).high;
  }

  // The same search run backward in time.
  function leave(broken: number, held: number): number {
    return -AutoMovieCoreMath.bracketedCrossing({
      f: (t: number): number => excess(-t),
      past,
      low: -held,
      high: -broken,
      tolerance: CONDITION_EDGE,
    }).high;
  }

  function peak(
    low: number,
    high: number,
    at: number,
    value: number,
  ): AutoMovieCoreMath.IBracketedMinimumResult {
    if (!(low < high)) return { at, value };
    const top: AutoMovieCoreMath.IBracketedMinimumResult =
      AutoMovieCoreMath.bracketedMinimum(
        (t: number): number => -excess(t),
        low,
        high,
        CONDITION_EDGE,
      );
    return -top.value > value ? { at: top.at, value: -top.value } : { at, value };
  }
}
