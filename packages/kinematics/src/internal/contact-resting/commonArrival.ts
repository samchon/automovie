import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { joinCovers } from "../moment-times/joinCovers";
import { maxMeetingCover } from "../moment-times/maxMeetingCover";
import { readyMeeting } from "../moment-times/readyMeeting";

/**
 * Verify all original gaps at the same second. Individual first arrivals
 * need not overlap.
 *
 * A moving, opaque gap can only supply a witness (proving feasibility on the
 * interval, not that no narrower window existed earlier) and never certifies
 * absence between readings. A standing gap with zero recession is piecewise
 * monotone between goer departures and braking-readiness instants, so checking
 * those breakpoints certifies exclusion in O(G) reads or brackets bisection.
 */
export function commonArrival(
  questions: readonly AutoMovieKinematicsMeetingTime.IProps[],
  first: number,
  cuts: Iterable<number>,
): IAutoMovieStagingResult<
  | { readonly type: "met"; readonly second: number }
  | { readonly type: "missed" }
  | { readonly type: "undecided" }
> {
  const { interval: { start, end }, step, tolerance } = questions[0]!;
  const allStanding = questions.every(({ standing }) => standing === true);
  if (allStanding) {
    const initial = inspect(first);
    if (!initial.success) return initial;
    if (initial.value.met) return { success: true, value: { type: "met", second: first } };
    if (first >= end) return { success: true, value: { type: "missed" } };
    if (initial.value.recedes.every((rate) => rate === 0)) {
      // Between goer departures and braking-readiness jumps, joinCovers(goers, t, 0)
      // is monotonically non-decreasing up to each breakpoint inclusive (a bounded
      // goer at t === leaves is skipped by joinCovers). Checking each breakpoint
      // either finds the first feasible piece to bisect or certifies exclusion.
      const breakpoints = standingBreakpoints(questions, first, end);
      let prev = first;
      let constant = true;
      for (const bp of breakpoints) {
        const at = inspect(bp);
        if (!at.success) return at;
        if (
          !at.value.recedes.every((rate) => rate === 0) ||
          !at.value.gaps.every((gap, index) => gap === initial.value.gaps[index])
        ) {
          constant = false;
          break;
        }
        if (at.value.met) return bisect(prev, bp);
        prev = bp;
      }
      if (constant) return { success: true, value: { type: "missed" } };
    }
  } else {
    // If any single standing question with zero recession is impossible across every
    // piecewise-monotone breakpoint on [start, end], the conjunction cannot be met.
    for (const question of questions) {
      if (question.standing !== true) continue;
      const atStart = inspectOne(question, start);
      if (!atStart.success) return atStart;
      if (atStart.value.met || atStart.value.recedes !== 0) continue;
      if (start >= end) return { success: true, value: { type: "missed" } };
      const breakpoints = standingBreakpoints([question], start, end);
      let impossible = true;
      for (const bp of breakpoints) {
        const at = inspectOne(question, bp);
        if (!at.success) return at;
        if (at.value.recedes !== 0 || at.value.gap !== atStart.value.gap || at.value.met) {
          impossible = false;
          break;
        }
      }
      if (impossible) return { success: true, value: { type: "missed" } };
    }
  }

  // On opaque moving targets, individual searches do not inspect schedule cuts.
  // First check whether supplied interval enclosures certify exclusion across all
  // cut-separated spans of [start, end] in O(K) without sampling their interiors.
  const allBorders = [
    ...new Set([
      ...cuts,
      ...questions.flatMap((question) => (question.cuts === undefined ? [] : [...question.cuts])),
    ]),
  ]
    .filter((at) => at > start && at < end)
    .sort((a, b) => a - b);
  const excludesSpan = (from: number, to: number): boolean => {
    const endSlack = to === end && tolerance > 0 ? tolerance / 4 : 0;
    for (const question of questions) {
      if (question.enclose === undefined) continue;
      const leastGap = question.enclose(from, to);
      if (leastGap !== null && leastGap > maxMeetingCover(question.goers, to, endSlack))
        return true;
    }
    return false;
  };
  if (questions.some((question) => question.enclose !== undefined)) {
    if (excludesSpan(start, end)) return { success: true, value: { type: "missed" } };
    if (allBorders.length > 0) {
      const spanEdges = [start, ...allBorders, end];
      let allExcluded = true;
      for (let i = 0; i + 1 < spanEdges.length; ++i) {
        if (!excludesSpan(spanEdges[i]!, spanEdges[i + 1]!)) {
          allExcluded = false;
          break;
        }
      }
      if (allExcluded) return { success: true, value: { type: "missed" } };
    }
  }
  let cursor = 0;
  let prevEarly = start;
  let checkedPrevEarly = false;
  while (cursor < allBorders.length && allBorders[cursor]! < first) {
    const cut = allBorders[cursor++]!;
    const check = inspect(cut);
    if (!check.success) return check;
    if (check.value.met) {
      if (!checkedPrevEarly) {
        const atPrev = inspect(prevEarly);
        if (!atPrev.success) return atPrev;
        if (atPrev.value.met) return { success: true, value: { type: "met", second: prevEarly } };
      }
      return bisect(prevEarly, cut);
    }
    prevEarly = cut;
    checkedPrevEarly = true;
  }

  const atFirst = inspect(first);
  if (!atFirst.success) return atFirst;
  if (atFirst.value.met) return { success: true, value: { type: "met", second: first } };
  if (start >= end) return { success: true, value: { type: "missed" } };

  if (first < end) {
    while (cursor < allBorders.length && allBorders[cursor]! <= first) ++cursor;
    let before = first;
    let second = Math.min(first + step, allBorders[cursor] ?? end, atFirst.value.next);
    while (second > before) {
      const check = inspect(second);
      if (!check.success) return check;
      if (check.value.met) return bisect(before, second);
      if (second >= end) break;
      while (cursor < allBorders.length && allBorders[cursor]! <= second) ++cursor;
      before = second;
      second = Math.min(second + step, allBorders[cursor] ?? end, check.value.next);
    }
  }
  return { success: true, value: { type: "undecided" } };

  function standingBreakpoints(
    list: readonly AutoMovieKinematicsMeetingTime.IProps[],
    from: number,
    to: number,
  ): readonly number[] {
    const points: number[] = [];
    for (const { goers } of list) {
      for (const goer of goers) {
        if (goer.leaves > from && goer.leaves < to) points.push(goer.leaves);
        for (const edge of readyMeeting(goer, 0))
          if (edge > from && edge < to) points.push(edge);
      }
    }
    points.sort((a, b) => a - b);
    const unique: number[] = [];
    for (const value of points)
      if (unique.length === 0 || unique[unique.length - 1] !== value) unique.push(value);
    unique.push(to);
    return unique;
  }

  function bisect(
    low: number,
    high: number,
  ): IAutoMovieStagingResult<{ readonly type: "met"; readonly second: number }> {
    let left = low;
    let right = high;
    // Keep a verified upper end even when a jump closes the gap.
    while (right - left > tolerance) {
      const mid = left + (right - left) / 2;
      if (mid <= left || mid >= right) break;
      const inner = inspect(mid);
      if (!inner.success) return inner;
      if (inner.value.met) right = mid;
      else left = mid;
    }
    return { success: true, value: { type: "met", second: right } };
  }

  function inspectOne(
    { target, goers }: AutoMovieKinematicsMeetingTime.IProps,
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
