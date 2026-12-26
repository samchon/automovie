import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingBaseCorrection,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFinding } from "./IFinding";
import type { IOpenSet } from "./IOpenSet";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import { crossingSeconds } from "./crossingSeconds";
import { meetsTime } from "./meetsTime";
import { statementInterval } from "./statementInterval";
import { targetSeconds } from "./targetSeconds";

/**
 * Give the seconds of a correction with its growth and its fading.
 *
 * What the author states comes first: the seconds over which an edge of a relation lets a
 * difference run out, then those of the base. Else a side takes the time in which the
 * slowest open coordinate could cross its range. It ends sooner at the nearest target that
 * is met without a correction, where something else decides an open coordinate, and with
 * the staging and the bodies. A body that rests cuts nothing, since a movement out of rest
 * would leave no time.
 *
 * @param violated Seconds in which something does not hold.
 * @param findings What does not hold in them.
 */
export function correctionTime(
  props: AutoMovieKinematicsBaseChecking.IProps,
  roots: Int32Array,
  placed: readonly IPlacedUnknown[],
  violated: IAutoMovieMotionInterval,
  findings: readonly IFinding[],
  open: IOpenSet,
): IAutoMovieMotionInterval {
  const { staging, schedule } = props;
  const first: readonly IFinding[] = findings.filter(
    ({ interval }): boolean => interval.start === violated.start,
  );
  const last: readonly IFinding[] = findings.filter(
    ({ interval }): boolean => interval.end === violated.end,
  );
  const [before, after]: readonly [number, number] = statedFade();
  const full: number = crossingSeconds(staging, roots, open);
  let start: number = violated.start -
    (edgeOver(first, "begin") ??
    (before >= 0 ? before : full));
  let end: number = violated.end +
    (edgeOver(last, "end") ??
    (after >= 0 ? after : full));

  const cut = (second: number): void => {
    if (second < violated.start) start = Math.max(start, second);
    if (second > violated.end) end = Math.min(end, second);
  };
  for (const number of open.statements)
    for (const second of targetSeconds(props, staging.statements[number]!, number))
      if (
        !findings.some(({ statement, interval }): boolean => statement === number && interval.start <= second && second <= interval.end)
      )
        cut(second);
  const blockedAtStart: Set<number> = new Set();
  const blockedAtEnd: Set<number> = new Set();
  for (const { unknown, interval } of placed) {
    if (!open.unknowns.has(unknown)) continue;
    if (interval.end === violated.start) blockedAtStart.add(unknown);
    if (interval.start === violated.end) blockedAtEnd.add(unknown);
  }
  const allBlockedAtStart: boolean = blockedAtStart.size >= open.unknowns.size;
  const allBlockedAtEnd: boolean = blockedAtEnd.size >= open.unknowns.size;
  for (const { unknown, interval } of placed) {
    if (!open.unknowns.has(unknown)) continue;
    // Do not collapse growth room to zero when another open unknown (e.g. a bearer) is still free before/after the violation.
    if (interval.end <= violated.start && (interval.end < violated.start || allBlockedAtStart))
      start = Math.max(start, interval.end);
    if (interval.start >= violated.end && (interval.start > violated.end || allBlockedAtEnd))
      end = Math.min(end, interval.start);
  }
  start = Math.max(start, schedule.seconds[0]!);
  end = Math.min(end, schedule.seconds[1]!);
  for (const [body, { from, to }] of staging.bodies.entries()) {
    if (
      ![...open.unknowns].some((one: number): boolean => one >= roots[body]! && one < roots[body + 1]!)
    )
      continue;
    start = Math.max(start, schedule.seconds[from]!);
    end = Math.min(end, schedule.seconds[to]!);
  }
  return {
    start: Math.min(start, violated.start),
    end: Math.max(end, violated.end),
  };

  /** Seconds of an edge when all that fails at this end fails right behind one, else nothing. */
  function edgeOver(
    ones: readonly IFinding[],
    side: "begin" | "end",
  ): number | null {
    let longest: number | null = null;
    for (const { statement: number, interval } of ones) {
      if (number < 0) return null;
      const one: IAutoMovieResolvedStatement = staging.statements[number]!;
      const over: number = (one.statement.type === "relation" ? one.statement[side]?.over : undefined) ??
        0;
      const { start: begins, end: ends }: IAutoMovieMotionInterval = statementInterval(
        one,
        schedule,
      )!;
      const near: boolean = side === "begin"
        ? interval.start === begins + over
        : interval.end === ends - over;
      if (over === 0 || !near) return null;
      longest = Math.max(longest ?? 0, over);
    }
    return longest;
  }

  /** The longest growth and fading that a base of a moved body states, or -1. */
  function statedFade(): readonly [number, number] {
    let longest: readonly [number, number] = [-1, -1];
    for (const one of staging.statements) {
      if (one.statement.type !== "base") continue;
      const fade: IAutoMovieStagingBaseCorrection.IFade | undefined = one.statement.correction?.fade;
      const body: number = one.bodies[0]!;
      const interval: IAutoMovieMotionInterval | null = statementInterval(
        one,
        schedule,
      );
      if (
        fade === undefined ||
        interval === null ||
        !meetsTime(interval, violated)
      )
        continue;
      if (
        ![...open.unknowns].some((unknown: number): boolean => unknown >= roots[body]! && unknown < roots[body + 1]!)
      )
        continue;
      longest =
        [Math.max(longest[0], fade.before), Math.max(longest[1], fade.after)];
    }
    return longest;
  }
}
