import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime as Meeting } from "../../services/AutoMovieKinematicsMeetingTime";
import { joinCovers } from "../moment-times/joinCovers";
import { readyMeeting } from "../moment-times/readyMeeting";

/**
 * Verify both original gaps at the same second. Individual first arrivals
 * need not overlap. A moving, opaque gap can only supply a witness, never
 * a proof that there was no contact between readings; a standing gap with
 * zero recession is monotone in time and certifies exclusion at the end.
 */
export function commonArrival(
  questions: readonly Meeting.IProps[],
  first: number,
  cuts: Iterable<number>,
): IAutoMovieStagingResult<
  | { readonly type: "met"; readonly second: number }
  | { readonly type: "missed" }
  | { readonly type: "undecided" }
> {
  const { interval: { end }, step, tolerance } = questions[0]!;
  const initial = inspect(first);
  if (!initial.success) return initial;
  if (initial.value.met) return { success: true, value: { type: "met", second: first } };
  if (first >= end) return { success: true, value: { type: "missed" } };

  // When every question is standing with zero recession, reach is monotonically
  // non-decreasing in time: checking `end` either certifies impossibility in O(1)
  // or brackets the exact first arrival for direct bisection without stepping.
  const allStanding = questions.every(({ standing }) => standing === true) &&
    initial.value.recedes.every((rate) => rate === 0);
  if (allStanding) {
    const finish = inspect(end);
    if (!finish.success) return finish;
    const constant = finish.value.recedes.every((rate) => rate === 0) &&
      finish.value.gaps.every((gap, index) => gap === initial.value.gaps[index]);
    if (constant) {
      if (!finish.value.met) return { success: true, value: { type: "missed" } };
      return bisect(first, end);
    }
  } else {
    // Even if only one question is standing with zero recession, its failure at `end`
    // certifies that the conjunction can never be met on [first, end].
    for (let i = 0; i < questions.length; ++i) {
      const question = questions[i]!;
      if (question.standing !== true || initial.value.recedes[i] !== 0) continue;
      const atEnd = inspectOne(question, end);
      if (!atEnd.success) return atEnd;
      if (atEnd.value.recedes === 0 && atEnd.value.gap === initial.value.gaps[i] && !atEnd.value.met)
        return { success: true, value: { type: "missed" } };
    }
  }

  const borders = [...new Set(cuts)]
    .filter((at) => at > first && at < end)
    .sort((a, b) => a - b);
  let cursor = 0;
  let before = first;
  let second = Math.min(first + step, borders[0] ?? end, initial.value.next);
  while (second > before) {
    const check = inspect(second);
    if (!check.success) return check;
    if (check.value.met) return bisect(before, second);
    if (second >= end) break;
    while (cursor < borders.length && borders[cursor]! <= second) ++cursor;
    before = second;
    second = Math.min(second + step, borders[cursor] ?? end, check.value.next);
  }
  return { success: true, value: { type: "undecided" } };

  function bisect(
    low: number,
    high: number,
  ): IAutoMovieStagingResult<{ readonly type: "met"; readonly second: number }> {
    let left = low;
    let right = high;
    // Keep a verified upper end even when a jump closes the gap.
    while (right - left > tolerance) {
      const mid = left + (right - left) / 2;
      if (!(left < mid && mid < right)) break;
      const inner = inspect(mid);
      if (!inner.success) return inner;
      if (inner.value.met) right = mid;
      else left = mid;
    }
    return { success: true, value: { type: "met", second: right } };
  }

  function inspectOne(
    { target, goers }: Meeting.IProps,
    at: number,
  ): IAutoMovieStagingResult<{ readonly met: boolean; readonly gap: number; readonly recedes: number; readonly next: number }> {
    const answer = target(at);
    if (!answer.success) return answer;
    const { at: { x: gap }, recedes } = answer.value;
    const met = gap <= joinCovers(goers, at, recedes) ||
      (at === end && tolerance > 0 && gap <= joinCovers(
        goers.filter(({ leaves }) => leaves < at), at + tolerance / 4, recedes,
      ));
    let next = end;
    for (const goer of goers)
      for (const edge of readyMeeting(goer, recedes))
        if (edge > at && edge < next) next = edge;
    return { success: true, value: { met, gap, recedes, next } };
  }

  function inspect(
    at: number,
  ): IAutoMovieStagingResult<{
    readonly met: boolean;
    readonly next: number;
    readonly gaps: readonly number[];
    readonly recedes: readonly number[];
  }> {
    let next = end;
    let met = true;
    const gaps: number[] = [];
    const recedes: number[] = [];
    for (const question of questions) {
      const one = inspectOne(question, at);
      if (!one.success) return one;
      if (!one.value.met) met = false;
      if (one.value.next < next) next = one.value.next;
      gaps.push(one.value.gap);
      recedes.push(one.value.recedes);
    }
    return { success: true, value: { met, next, gaps, recedes } };
  }
}
