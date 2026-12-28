import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime as Meeting } from "../../services/AutoMovieKinematicsMeetingTime";
import { joinCovers } from "../moment-times/joinCovers";
import { readyMeeting } from "../moment-times/readyMeeting";

/**
 * Verify both original gaps at the same second. Individual first arrivals
 * need not overlap. A moving, opaque gap can only supply a witness, never
 * a proof that there was no contact between readings.
 */
export function commonArrival(
  questions: readonly Meeting.IProps[],
  first: number,
  cuts: Iterable<number>,
): IAutoMovieStagingResult<number | null> {
  const { interval: { end }, step, tolerance } = questions[0]!;
  let borders: number[] | undefined;
  let cursor = 0;
  let second = first;
  let before = first;
  for (;;) {
    const check = inspect(second);
    if (!check.success) return check;
    if (check.value.met) {
      // Keep a verified upper end even when a jump closes the gap.
      while (second - before > tolerance) {
        const mid = before + (second - before) / 2;
        if (!(before < mid && mid < second)) break;
        const inner = inspect(mid);
        if (!inner.success) return inner;
        if (inner.value.met) second = mid;
        else before = mid;
      }
      return { success: true, value: second };
    }
    if (second >= end) break;
    borders ??= [...new Set(cuts)]
      .filter((at) => at > first && at < end)
      .sort((a, b) => a - b);
    while (cursor < borders.length && borders[cursor]! <= second) ++cursor;
    before = second;
    second = Math.min(second + step, borders[cursor] ?? end, check.value.next);
    if (!(second > before)) break;
  }
  return { success: true, value: null };

  function inspect(at: number): IAutoMovieStagingResult<{ met: boolean; next: number }> {
    let next = end;
    let met = true;
    for (const { target, goers } of questions) {
      const answer = target(at);
      if (!answer.success) return answer;
      const { at: { x: gap }, recedes } = answer.value;
      if (gap > joinCovers(goers, at, recedes) &&
          !(at === end && tolerance > 0 && gap <= joinCovers(
            goers.filter(({ leaves }) => leaves < at), at + tolerance / 4, recedes,
          ))) met = false;
      for (const goer of goers)
        for (const edge of readyMeeting(goer, recedes))
          if (edge > at && edge < next) next = edge;
    }
    return { success: true, value: { met, next } };
  }
}
