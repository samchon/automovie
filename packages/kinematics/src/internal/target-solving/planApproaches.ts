import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { rollingEnds } from "../contact-resting/rollingEnds";
import type { IKeyedRun } from "../joint-keeping/IKeyedRun";
import type { IStated } from "../joint-keeping/IStated";
import { keyedRuns } from "../joint-keeping/keyedRuns";
import { statedBy } from "../joint-keeping/statedBy";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IApproach } from "./IApproach";
import type { IApproachPlan } from "./IApproachPlan";
import type { IPosedTarget } from "./IPosedTarget";
import { PLAIN_APPROACH } from "./PLAIN_APPROACH";
import { approachOf } from "./approachOf";

/**
 * Tell for each freedom when it sets off for each of its targets.
 *
 * It is decided for each one by itself: it sets off where another statement decided it
 * last, or a little before the target before it is met, so that nothing comes to a dead stop
 * there. A statement that lasts keeps what it reads, so the targets behind its begin and
 * behind its end are lists of their own. So are those from the first to the last key of a
 * row, through which its pace leads. The approach of the strongest statement that states one
 * counts.
 *
 * @param step Number of the step. What earlier ones have finished stays.
 * @param targets In order of time.
 */
export function planApproaches(
  timed: ITimed,
  step: number,
  targets: readonly IPosedTarget[],
): readonly IApproachPlan[] {
  const { staging, schedule, steps } = timed;
  const { seconds } = schedule;
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const bases: readonly { readonly stated: IStated; readonly interval: IAutoMovieMotionInterval }[] =
    staging.statements.flatMap(({ statement }, number) =>
      statement.type === "base"
        ? [
            {
              stated: statedBy(staging, [number]),
              interval: statementInterval(staging, seconds, number),
            },
          ]
        : [],
    );
  const plans: IApproachPlan[] = [];
  for (const [body, freedom] of freedomsOf(targets)) {
    const life: IAutoMovieMotionInterval = {
      start: seconds[staging.bodies[body]!.from]!,
      end: seconds[staging.bodies[body]!.to]!,
    };
    const own: readonly number[] = [...targets.keys()].filter((index) =>
      isLaid(targets[index]!, body, freedom),
    );
    const kept: readonly number[] = own.map((index) => targets[index]!.second).filter(
      (second) => isKept(second, body, freedom),
    );
    const stated: readonly IAutoMovieMotionInterval[] = [
      ...bases.flatMap((base) => (base.stated(body, freedom) ? [base.interval] : [])),
      ...timed.rates.flatMap((run) => (run.body === body && run.coordinate === freedom ? [run.interval] : [])),
    ];
    const runs: readonly IKeyedRun[] = freedom === "root"
      ? []
      : keyedRuns(timed, body, freedom, stated);
    const open: readonly IRootSection[] = sections.filter(
      (one) => one.body === body && one.by === "rest",
    );
    const starts: readonly number[] = [
      life.start,
      ...steps[step]!.stretches.filter((one) => one.body === body).map((one) => seconds[one.from]!),
      ...stated.map(({ end }) => end),
      // What rolls until then is led by that and by no way.
      ...rollingEnds(timed, body, freedom),
      ...(freedom === "root" ? open.map(({ interval }) => interval.start) : []),
      ...kept,
      ...runs.flatMap(({ interval }) => [interval.start, interval.end]),
    ];
    const lists: Map<number, number[]> = new Map();
    for (const index of own) {
      const { second } = targets[index]!;
      const start: number = Math.max(
        life.start,
        ...starts.filter((one) => one < second),
      );
      lists.set(start, [...(lists.get(start) ?? []), index]);
    }
    for (const [start, list] of lists) {
      const untils: readonly number[] = [
        ...stated.map((one) => one.start),
        ...(freedom === "root" ? open.map(({ interval }) => interval.end) : []),
      ];
      const last: number = targets[list.at(-1)!]!.second;
      const stands: boolean = kept.includes(start) &&
        isKeptBehind(start, body, freedom);
      plans.push({
        body,
        freedom,
        start,
        until: Math.min(life.end, ...untils.filter((one) => one >= last && one > start)),
        stands,
        paced: stands ? null : (runs.find(({ interval }) => interval.start <= start && start < interval.end) ?? null),
        meets: list
          .filter((index) => targets[index]!.second > start)
          .map((index, place, all) => meetOf(index, body, freedom, start, place === 0 ? null : targets[all[place - 1]!]!.second)),
      });
    }
  }
  return plans;

  /** Statements of a target that decide a freedom there, by their part of the pose. */
  function decidersOf(
    { knot, statements }: IPosedTarget,
    body: number,
    freedom: "root" | number,
  ): readonly number[] {
    return knot.asked
      .filter((part) => part.unknowns.some((one) => holds(one, body, freedom)))
      .flatMap((part) => [...part.statements])
      .filter((statement) => statements.includes(statement));
  }

  function lastsAt(
    second: number,
    body: number,
    freedom: "root" | number,
  ): readonly IAutoMovieMotionInterval[] {
    return targets
      .filter((one) => one.second === second)
      .flatMap((one) => decidersOf(one, body, freedom))
      // Keys want a value at their seconds and keep nothing between them.
      .filter((statement) => staging.statements[statement]!.statement.type !== "keys")
      .map((statement) => statementInterval(staging, seconds, statement))
      .filter(({ start, end }) => start < end);
  }

  /** Whether a statement that lasts begins or ends at a target. */
  function isKept(
    second: number,
    body: number,
    freedom: "root" | number,
  ): boolean {
    return lastsAt(second, body, freedom).length > 0;
  }

  function isKeptBehind(
    second: number,
    body: number,
    freedom: "root" | number,
  ): boolean {
    return lastsAt(second, body, freedom).some(({ start }) => start === second);
  }

  function meetOf(
    index: number,
    body: number,
    freedom: "root" | number,
    start: number,
    before: number | null,
  ): IApproachPlan.IMeet {
    const target: IPosedTarget = targets[index]!;
    const deciders: readonly number[] = [...decidersOf(target, body, freedom)].sort(
      (a, b) => rankOf(staging.statements[a]!) - rankOf(staging.statements[b]!) || a - b,
    );
    const reading: readonly number[] = deciders.filter((statement) =>
      timed.reads.statements[statement]!.may.some((one) =>
        holds(one, body, freedom),
      ),
    );
    const { statement, approach }: IOwner = ownerOf(
      [...reading, ...deciders],
      target.second,
    );
    const { from, pace, overlap } = approach;
    const mine: IApproach.IOwn | undefined =
      freedom === "root"
        ? undefined
        : approach.own.find(
            (one) => one.body === body && one.coordinates.includes(freedom),
          );
    const free: number = before === null
      ? start
      : Math.max(start, before - overlap * (target.second - before));
    const common: number = from === null ? free : seconds[from]!;
    const origin: number = mine === undefined || mine.from === null
      ? common
      : seconds[mine.from]!;
    const own: IApproach.IPace = mine?.pace ?? pace;
    // A way that has set off before this leg goes on from where it is at the begin of the leg.
    const now: number = seconds[timed.begin]!;
    const rawBegin: number = origin + (mine?.later ?? 0);
    // When an earlier lasting or kept boundary starts this plan after an earlier valid `from`,
    // keep the approach inside the plan while leaving invalid `rawBegin >= target.second` to be reported.
    const begin: number =
      rawBegin < start && rawBegin < target.second ? start : rawBegin;
    return {
      target: index,
      statement,
      time: {
        begin: timed.begin === 0 ? begin : Math.max(begin, Math.min(now, start)),
        peak: own.peak,
        share: own.passes,
        stop: null,
      },
      isBeginStated: from !== null || (mine !== undefined && (mine.from !== null || mine.later !== 0)),
      beside: (mine?.beside ?? []).map((one) => ({
        begin: seconds[one.from]!,
        end: seconds[one.to]!,
        peak: one.peak,
        change: one.change[mine!.coordinates.indexOf(freedom as number)]!,
      })),
    };
  }

  /** The first statement that states an approach to this second. */
  function ownerOf(statements: readonly number[], second: number): IOwner {
    for (const statement of statements) {
      // A relation is approached at its begin alone.
      if (statementInterval(staging, seconds, statement).start !== second)
        continue;
      const approach: IApproach | null = approachOf(
        staging.statements[statement]!,
      );
      if (approach !== null) return { statement, approach };
    }
    return { statement: statements[0]!, approach: PLAIN_APPROACH };
  }
}

/** The approach of a statement. */
interface IOwner {
  readonly statement: number;
  readonly approach: IApproach;
}

function rankOf({ rank }: IAutoMovieResolvedStatement): number {
  // Every relation, goal, path and row of keys has a rank. Only what is no wish has none.
  return rank ?? 0;
}

function holds(
  one: IPosedTarget["laid"][number],
  body: number,
  freedom: "root" | number,
): boolean {
  return one.body === body &&
    (freedom === "root" ? one.root : one.coordinates.includes(freedom));
}

function isLaid(
  { laid }: IPosedTarget,
  body: number,
  freedom: "root" | number,
): boolean {
  return laid.some((one) => holds(one, body, freedom));
}

/** Every freedom that a target gives a value, each once. */
function freedomsOf(
  targets: readonly IPosedTarget[],
): readonly (readonly [body: number, freedom: "root" | number])[] {
  const found: Map<string, readonly [number, "root" | number]> = new Map();
  for (const { laid } of targets)
    for (const { body, root, coordinates } of laid)
      for (
        const freedom of
        [...(root ? (["root"] as const) : []), ...coordinates]
      )
        found.set(`${body}/${freedom}`, [body, freedom]);
  return [...found.values()];
}
