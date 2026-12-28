import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMovementPlan } from "../movement-plan/IMovementPlan";
import type { IFinding } from "./IFinding";
import type { IOpenSet } from "./IOpenSet";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import { crossingSeconds } from "./crossingSeconds";
import { meetsTime } from "./meetsTime";
import { statementInterval } from "./statementInterval";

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
 * @param targetsOf Lists the seconds at which a statement states a target.
 */
export function correctionTime(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  plan: IMovementPlan,
  placed: ReadonlyMap<number, readonly IPlacedUnknown[]>,
  violated: IAutoMovieMotionInterval,
  findings: readonly IFinding[],
  open: IOpenSet,
  targetsOf: (statement: number) => readonly number[],
): IAutoMovieMotionInterval {
  /** The bodies of which something may move. */
  const moved: ReadonlySet<number> = new Set(
    Array.from(open.unknowns, (unknown) => plan.owners[unknown]!),
  );
  const first: IFinding[] = [];
  const last: IFinding[] = [];
  const findingsByStatement: Map<number, IAutoMovieMotionInterval[]> = new Map();
  for (let i: number = 0; i < findings.length; ++i) {
    const finding: IFinding = findings[i]!;
    if (finding.interval.start === violated.start) first.push(finding);
    if (finding.interval.end === violated.end) last.push(finding);
    let list: IAutoMovieMotionInterval[] | undefined =
      findingsByStatement.get(finding.statement);
    if (list === undefined) {
      list = [];
      findingsByStatement.set(finding.statement, list);
    }
    list.push(finding.interval);
  }
  const [before, after]: readonly [number, number] = statedFade();
  const full: number = crossingSeconds(staging, plan, open);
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
  for (const number of open.statements) {
    const own: readonly IAutoMovieMotionInterval[] | undefined =
      findingsByStatement.get(number);
    for (const second of targetsOf(number)) {
      let covered: boolean = false;
      if (own !== undefined) {
        for (let i: number = 0; i < own.length; ++i) {
          const interval: IAutoMovieMotionInterval = own[i]!;
          if (interval.start <= second && second <= interval.end) {
            covered = true;
            break;
          }
        }
      }
      if (!covered) cut(second);
    }
  }
  const blockedAtStart: Set<number> = new Set();
  const blockedAtEnd: Set<number> = new Set();
  for (const unknown of open.unknowns) {
    const list: readonly IPlacedUnknown[] | undefined = placed.get(unknown);
    if (list === undefined) continue;
    for (let i: number = 0; i < list.length; ++i) {
      const { interval, afterStart }: IPlacedUnknown = list[i]!;
      if (interval.end < violated.start) {
        if (interval.end > start) start = interval.end;
      } else if (interval.end === violated.start) {
        blockedAtStart.add(unknown);
      }
      if (interval.start > violated.end) {
        if (interval.start < end) end = interval.start;
      } else if (!afterStart && interval.start === violated.end) {
        blockedAtEnd.add(unknown);
      }
    }
  }
  // Do not collapse growth room to zero when another open unknown (e.g. a bearer) is still free before/after the violation.
  if (blockedAtStart.size >= open.unknowns.size && violated.start > start)
    start = violated.start;
  if (blockedAtEnd.size >= open.unknowns.size && violated.end < end)
    end = violated.end;
  start = Math.max(start, schedule.seconds[0]!);
  end = Math.min(end, schedule.seconds[1]!);
  for (const body of moved) {
    const { from, to } = staging.bodies[body]!;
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
    for (const body of moved) for (const fade of plan.fades.get(body) ?? []) {
      if (!meetsTime(fade.interval, violated)) continue;
      longest =
        [Math.max(longest[0], fade.before), Math.max(longest[1], fade.after)];
    }
    return longest;
  }
}
