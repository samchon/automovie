import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { placesRootAlone } from "../contact-resting/placesRootAlone";
import { rollingEnds } from "../contact-resting/rollingEnds";
import type { IKeyedRun } from "../joint-keeping/IKeyedRun";
import type { IStated } from "../joint-keeping/IStated";
import { keyedAt } from "../joint-keeping/keyedAt";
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
import { bearingLink } from "./bearingLink";
import { partLeaders } from "./partLeaders";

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
 * The way of a root that hangs on a moving link lies in the axes of that link, so the body stays in its hold however
 * the link swings between two targets. Where a base takes the root over behind it, its way lies in the world as the base.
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
  const bases: readonly { readonly number: number; readonly stated: IStated; readonly interval: IAutoMovieMotionInterval }[] =
    staging.statements.flatMap(({ statement }, number) =>
      statement.type === "base"
        ? [
            {
              number,
              stated: statedBy(staging, [number]),
              interval: statementInterval(staging, seconds, number),
            },
          ]
        : [],
    );
  const targetsBySecond: Map<number, IPosedTarget[]> = new Map();
  for (let i: number = 0; i < targets.length; ++i) {
    const t: IPosedTarget = targets[i]!;
    let list: IPosedTarget[] | undefined = targetsBySecond.get(t.second);
    if (list === undefined) {
      list = [];
      targetsBySecond.set(t.second, list);
    }
    list.push(t);
  }
  /** What leads each part of a target. Each freedom asks for it again. */
  const leaders: Map<IPosedTarget, ReturnType<typeof partLeaders>> = new Map();
  const plans: IApproachPlan[] = [];
  for (const [body, freedom] of freedomsOf(targets)) {
    const life: IAutoMovieMotionInterval = {
      start: seconds[staging.bodies[body]!.from]!,
      end: seconds[staging.bodies[body]!.to]!,
    };
    const own: number[] = [];
    for (let i: number = 0; i < targets.length; ++i)
      if (isLaid(targets[i]!, body, freedom)) own.push(i);
    const keptSet: Set<number> = new Set();
    const keptBehindSet: Set<number> = new Set();
    const kept: number[] = [];
    for (let i: number = 0; i < own.length; ++i) {
      const sec: number = targets[own[i]!]!.second;
      if (keptSet.has(sec)) continue;
      const lasting: readonly IAutoMovieMotionInterval[] = lastsAt(
        sec,
        body,
        freedom,
      );
      if (lasting.length > 0) {
        keptSet.add(sec);
        kept.push(sec);
        if (lasting.some(({ start }) => start === sec)) keptBehindSet.add(sec);
      }
    }
    const stated: readonly IAutoMovieMotionInterval[] = [
      ...bases.flatMap((base) => (base.stated(body, freedom) ? [base.interval] : [])),
      ...timed.rates.flatMap((run) => (run.body === body && run.coordinate === freedom ? [run.interval] : [])),
      // The joints that set the pace of a path have their curves over all of it.
      ...timed.ways.flatMap(({ interval, joints }) =>
        (joints?.some((one) => one.body === body && one.coordinate === freedom) ? [interval] : [])),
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
    for (let i: number = 0; i < own.length; ++i) {
      const index: number = own[i]!;
      const { second } = targets[index]!;
      const restSection: IRootSection | undefined =
        freedom === "root"
          ? open.find(
              ({ interval }) =>
                interval.start <= second &&
                (second < interval.end ||
                  (second === interval.end &&
                    (!open.some(({ interval: other }) => other.start === second) ||
                      arrivesFromBefore(targets[index]!, body)))),
            )
          : undefined;
      let start: number =
        restSection === undefined
          ? life.start
          : Math.max(life.start, restSection.interval.start);
      for (let s: number = 0; s < starts.length; ++s) {
        const one: number = starts[s]!;
        if (one < second && one > start) start = one;
      }
      // An explicit approach within a base leaves its earlier keys in place. The first
      // two moments of a base are its bounds, followed by a moment for each key.
      if (freedom !== "root")
        for (const base of bases) {
          if (
            base.interval.start >= second ||
            second > base.interval.end ||
            !base.stated(body, freedom)
          )
            continue;
          const { statement, moments, coordinates } = staging.statements[base.number]!;
          if (statement.type !== "base") continue;
          start = Math.max(start, base.interval.start);
          let use: number = 0;
          for (const [key, { values }] of statement.keys.entries()) {
            const at: number = seconds[moments[key + 2]!]!;
            if (
              start < at &&
              at < second &&
              coordinates.slice(use, use + values.length).some((
              one,
            ) => one.coordinates.includes(freedom))
            )
              start = at;
            use += values.length;
          }
        }
      let bucket: number[] | undefined = lists.get(start);
      if (bucket === undefined) {
        bucket = [];
        lists.set(start, bucket);
      }
      bucket.push(index);
    }
    const untils: readonly number[] = [
      ...stated.map((one) => one.start),
      ...(freedom === "root" ? open.map(({ interval }) => interval.end) : []),
    ];
    for (const [start, list] of lists) {
      const last: number = targets[list[list.length - 1]!]!.second;
      const run = runs.find(
        ({ interval }) => interval.start <= start && start < interval.end,
      );
      // A lasting constraint splits the plan, but a row that states the speed of this
      // very axis there carries its pace through the cut. An unstated speed
      // still leaves the next approach to the constraint.
      const stands: boolean = keptBehindSet.has(start) && (run === undefined ||
        freedom === "root" || (keyedAt(staging.statements[run.statement]!, seconds, start).get(freedom)?.rate ??
          null) === null);
      // A continuing base takes the coordinate back at the wish.
      let until: number = freedom !== "root" && stated.some((one) => one.start <= last && last < one.end)
        ? last
        : life.end;
      for (let u: number = 0; u < untils.length; ++u) {
        const one: number = untils[u]!;
        if (one >= last && one > start && one < until) until = one;
      }
      const hangs: IApproachPlan["hangs"] | null = freedom === "root" && !stated.some((
        one,
      ) => one.start === until)
        ? hangsDuring(open, start, until)
        : null;
      const meets = list
        .filter((index) => targets[index]!.second > start)
        .map((index, place, all) => meetOf(index, body, freedom, start, place === 0 ? null : targets[all[place - 1]!]!.second));
      // Leave the base running up to the stated departure, including its rate.
      // A delay of just this coordinate still holds it from the common departure.
      let departure: number = start;
      const first = meets[0];
      if (
        freedom !== "root" &&
        !stands &&
        run === undefined &&
        first?.isBeginStated
      ) {
        const from = approachOf(staging.statements[first.statement]!)?.from;
        const arrival = targets[first.target]!.second;
        if (from !== undefined && from !== null && start < seconds[from]! && seconds[from]! < arrival &&
          bases.some((base) => base.interval.start <= start && arrival <= base.interval.end && base.stated(body, freedom))) {
          departure = seconds[from]!;
          for (const meet of meets) {
            departure = Math.min(departure, meet.time.begin);
            for (const beside of meet.beside)
              departure =
              Math.min(departure, beside.begin);
          }
          departure = Math.max(start, departure);
        }
      }
      plans.push({
        body,
        freedom,
        start: departure,
        until,
        stands,
        ...(hangs === null ? {} : { hangs }),
        paced: stands ? null : (run ?? null),
        meets,
      });
    }
  }
  return plans;

  /** The link on which a body hangs all along a time, or `null` where none does or no target tells where it hung there first. */
  function hangsDuring(
    open: readonly IRootSection[],
    start: number,
    until: number,
  ): IApproachPlan["hangs"] | null {
    const section: IRootSection | undefined = open.find(({ interval }) =>
      interval.start <= start && start < interval.end && until <= interval.end);
    const on: ReturnType<typeof bearingLink> = section === undefined
      ? null
      : bearingLink(staging, section);
    if (section === undefined || on === null) return null;
    let from: number = -1;
    for (const [index, { second }] of targets.entries())
      if (section.interval.start <= second && second <= start) from = index;
    return from < 0 ? null : { on, from };
  }

  /**
   * Whether a statement brings the root to its place where two open sections meet.
   *
   * A wish wants its pose at that second, and so does a contact that places the root alone and says
   * how it is led there. The way to it is in the section before. In the next one it would have no
   * time. Any other new contact starts with the following section.
   */
  function arrivesFromBefore(target: IPosedTarget, body: number): boolean {
    return decidersOf(target, body, "root").some((number) => {
      const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
      if (resolved.statement.type === "goal")
        return timed.reads.statements[number]!.may.some((one) => one.body === body && one.root);
      return placesRootAlone(timed, body, number) && approachOf(resolved) !== null &&
        statementInterval(staging, seconds, number).start === target.second;
    });
  }

  /** Statements of a target that decide a freedom there, by their part of the pose or by what this part follows. */
  function decidersOf(
    target: IPosedTarget,
    body: number,
    freedom: "root" | number,
  ): readonly number[] {
    const { knot: { asked, carried = [] }, statements } = target;
    let own: ReturnType<typeof partLeaders> | undefined = leaders.get(target);
    if (own === undefined)
      leaders.set(target, (own = partLeaders(staging, asked, carried, statements)));
    return [
      ...own.flatMap((deciders, index) => (asked[index]!.unknowns.some((one) => holds(one, body, freedom)) ? deciders : [])),
      ...(freedom === "root" ? carried.flatMap((one) => (one.body === body && statements.includes(one.statement) ? [one.statement] : [])) : []),
    ];
  }

  function lastsAt(
    second: number,
    body: number,
    freedom: "root" | number,
  ): readonly IAutoMovieMotionInterval[] {
    const atSecond: readonly IPosedTarget[] = targetsBySecond.get(second) ?? [];
    const out: IAutoMovieMotionInterval[] = [];
    for (let i: number = 0; i < atSecond.length; ++i) {
      const deciders = decidersOf(atSecond[i]!, body, freedom);
      for (let j: number = 0; j < deciders.length; ++j) {
        const statement: number = deciders[j]!;
        // Keys want a value at their seconds and keep nothing between them.
        if (staging.statements[statement]!.statement.type === "keys") continue;
        const span: IAutoMovieMotionInterval = statementInterval(
          staging,
          seconds,
          statement,
        );
        if (span.start < span.end) out.push(span);
      }
    }
    return out;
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
    // A begin at the earlier wish of this very freedom leaves the overlap with that wish to it. Any other
    // freedom has none to overlap with there.
    const isJoined: boolean = from !== null && before === seconds[from]!;
    const common: number = from === null || isJoined ? free : seconds[from]!;
    const origin: number = mine === undefined || mine.from === null
      ? common
      : seconds[mine.from]!;
    const own: IApproach.IPace = mine?.pace ?? pace;
    // A way that has set off before this leg goes on from where it is at the begin of the leg.
    const now: number = seconds[timed.begin]!;
    const rawBegin: number = origin + (mine?.later ?? 0);
    // When an earlier lasting or kept boundary starts this plan after an earlier valid `from`,
    // keep the approach inside the plan while leaving invalid `rawBegin >= target.second` to be reported.
    const clampedToStart: boolean = rawBegin < start &&
      rawBegin < target.second;
    const begin: number = clampedToStart ? start : rawBegin;
    return {
      target: index,
      statement,
      time: {
        begin: timed.begin === 0 ? begin : Math.max(begin, Math.min(now, start)),
        peak: own.peak,
        share: own.passes,
        stop: null,
      },
      // One that overlaps begins by a share of its time, as without a stated begin.
      isBeginStated:
        !clampedToStart &&
        ((from !== null && !(isJoined && overlap > 0)) ||
          (mine !== undefined && (mine.from !== null || mine.later !== 0))),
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
