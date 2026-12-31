import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { distinctSeconds } from "../curve-writing/distinctSeconds";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { listUnknowns } from "../staging-reading/listUnknowns";
import type { IFinding } from "./IFinding";
import type { IOpenSet } from "./IOpenSet";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import type { IPreparedCheck } from "./IPreparedCheck";
import type { ISpanDraft } from "./ISpanDraft";
import { correctionTime } from "./correctionTime";
import { growOpenSet } from "./growOpenSet";
import { linkDrafts } from "./linkDrafts";
import { listBends } from "./listBends";
import { meetsTime } from "./meetsTime";
import { placedLock } from "./placedLock";
import { prepareGraph } from "./prepareGraph";
import { prepareTargets } from "./prepareTargets";
import { reachEdge } from "./reachEdge";
import { statementInterval } from "./statementInterval";

/**
 * Choose which solves mend the violations of a movement.
 *
 * Each violation opens what it lets move and nothing else has decided, with all that other
 * statements connect to it. Then it takes its time, and what counts in that time may
 * connect more, so both are found again until neither grows. Two that share something open
 * and whose times overlap are one. A violation that nothing may mend gives no span and
 * stays in the list of violations.
 */
export function chooseSpans(
  props: AutoMovieKinematicsBaseChecking.IProps,
  missed: readonly IFinding[],
  separated?: ReadonlySet<number>,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedSpan[]> {
  if (missed.length === 0) return { success: true, value: [] };
  const findings: readonly IFinding[] = missed.map(reachEdge(props));
  const { staging } = props;
  const plan: IPreparedCheck.IGraph =
    props.prepared?.graph() ?? prepareGraph(props);
  const { roots, index: graph, placed: declared, holders: heldByAll } = plan;
  if (!declared.success) return declared;
  // The movement of a common mass decides the roots of its bodies, unless it only shares their weight.
  type Placement = IPlacedUnknown & { readonly mass?: true };
  const byUnknown = new Map<number, Placement[]>();
  const addPlacement = (row: Placement): void => {
    const previous = byUnknown.get(row.unknown);
    if (previous === undefined) byUnknown.set(row.unknown, [row]);
    else previous.push(row);
  };
  for (const row of declared.value) addPlacement(row);
  // Conditions belong to this movement. The prepared graph can serve a
  // later movement in which the same lock opens at a different time.
  for (const { statement, interval } of props.opened ?? []) {
    const row = staging.statements[statement]!;
    if (row.statement.type !== "lock" || row.statement.while === undefined) continue;
    const whole = statementInterval(row, props.schedule);
    if (!whole) continue;
    const start = Math.max(interval.start, whole.start);
    const end = Math.min(interval.end, whole.end);
    if (start >= end) continue;
    placedLock(props, roots, row, { start, end }, addPlacement);
  }
  for (const { bodies, interval, leads } of props.masses)
    if (leads !== false)
      for (const body of bodies)
        addPlacement({ unknown: roots[body]!, interval, mass: true });
  // One joined correction may cross a declared base. Its free side still
  // needs a root, while solveSpan and joinSpan protect each placed section.
  type Section = { start: number; end: number; afterStart: boolean };
  const sections = new Map<number, readonly Section[]>();
  function placedThroughout(unknown: number, time: IAutoMovieMotionInterval): boolean {
    let list = sections.get(unknown);
    if (!list) {
      const joined: Section[] = [];
      const times = byUnknown.get(unknown)!
        .filter((one) => one.holder === undefined && !one.mass)
        .sort((a, b) => a.interval.start - b.interval.start ||
          Number(!!a.afterStart) - Number(!!b.afterStart));
      for (const { interval: { start, end }, afterStart = false } of times) {
        const last = joined.at(-1);
        if (last && start <= last.end) last.end = Math.max(last.end, end);
        else joined.push({ start, end, afterStart });
      }
      sections.set(unknown, list = joined);
    }
    return list.some(({ start, end, afterStart }) =>
      (start < time.start || (!afterStart && start === time.start)) && time.end <= end);
  }
  const targetsOf: ReturnType<typeof prepareTargets> = prepareTargets(props);
  const grow: ReturnType<typeof growOpenSet> = growOpenSet(
    props,
    graph,
    heldByAll,
    separated,
  );

  // A support miss whose body is already mass-led (and not unled-mass-shifted) is dropped by
  // `mendableSpans`. Dropping it before `settle` and `linkDrafts` prevents it from opening
  // unrelated joints and widening overlapping contact or goal spans, while keeping the miss in
  // `checked.violations` for findings, scoring and `findTipped`.
  const isUnmendableSupport = (miss: IFinding): boolean => {
    if (miss.statement >= 0 || miss.of.type !== "limit" || miss.of.field !== "support")
      return false;
    let coveredByLed: boolean = false;
    for (const { bodies, interval: { start, end }, leads } of props.masses) {
      if (start > miss.worst || miss.worst > end) continue;
      if (!bodies.some((body) => miss.bodies.includes(body))) continue;
      if (leads === false) return false;
      coveredByLed = true;
    }
    return coveredByLed;
  };
  let drafts: readonly ISpanDraft[] = findings
    .flatMap((miss, index: number): readonly ISpanDraft[] => {
      if (isUnmendableSupport(miss)) return [];
      const draft: ISpanDraft = settle([index]);
      return draft.open.unknowns.size > 0 ? [draft] : [];
    });
  // A joined span may reach others that none of its parts had reached, so it is looked at again until none touch.
  for (let apart: ReadonlySet<ISpanDraft> = new Set(); ;) {
    const count: number = drafts.length;
    const edges = linkDrafts(drafts, apart);
    if (edges.length === 0) break;
    apart = new Set(drafts);
    const groups: Map<number, ISpanDraft[]> = new Map();
    for (
      const [index, group] of
      AutoMovieGeometryDependency.group(count, edges).entries()
    ) {
      const own: ISpanDraft[] | undefined = groups.get(group);
      if (own === undefined) groups.set(group, [drafts[index]!]);
      else own.push(drafts[index]!);
    }
    drafts = [...groups.values()].map((
      own: readonly ISpanDraft[],
    ): ISpanDraft => (own.length === 1
      ? own[0]!
      : settle(own.flatMap((draft: ISpanDraft): readonly number[] => draft.findings).sort(rising))));
  }
  const ordered: readonly ISpanDraft[] = [...drafts].sort(
    (a: ISpanDraft, b: ISpanDraft): number => a.interval.start - b.interval.start || a.findings[0]! - b.findings[0]!,
  );

  const spans: IAutoMovieResolvedSpan[] = [];
  for (const { findings: own, violated, interval, open } of ordered) {
    const unknowns: readonly IAutoMovieResolvedPart.IUnknown[] = listUnknowns(
      roots,
      open.unknowns,
    );
    const wrong: readonly IFinding[] = own.map(
      (index: number): IFinding => findings[index]!,
    );
    const statements: Int32Array = Int32Array.from(open.statements).sort(
      rising,
    );
    const { worst } = wrong.reduce(
      (a: IFinding, b: IFinding): IFinding => (b.weight > a.weight ? b : a),
    );
    const targets: number[] = Array.from(statements)
      .flatMap(targetsOf)
      .filter((second: number): boolean => second >= violated.start && second <= violated.end);
    // Include target moments of goals, keys, and point paths acting on coordinates or attachment
    // chains read by this span (including transitive holders, rig couplings, and mass/carried
    // dependencies of its open statements), without admitting unrelated limbs of the same body.
    const affectedUnknowns: Set<number> = new Set(open.unknowns);
    if (statements.length > 0) {
      const affectedQueue: number[] = [...affectedUnknowns];
      const visitedTies: Set<number> = new Set();
      const visitedHeld: Set<number> = new Set();
      const addUnknown = (u: number): void => {
        if (affectedUnknowns.has(u)) return;
        affectedUnknowns.add(u);
        affectedQueue.push(u);
      };
      const addBodyAll = (body: number): void => {
        const from: number = roots[body]!;
        const to: number = roots[body + 1]!;
        for (let u: number = from; u < to; ++u) addUnknown(u);
      };
      for (const finding of wrong)
        if (finding.statement < 0)
          for (const one of finding.reads)
            for (const u of unknownNumbers(roots, one)) addUnknown(u);
      for (const number of statements) {
        const read = props.reads.statements[number]!;
        for (const u of read.reads) addUnknown(u);
        for (const body of read.masses) addBodyAll(body);
        for (const body of read.carried) addUnknown(roots[body]!);
      }
      for (let cursor: number = 0; cursor < affectedQueue.length; ++cursor) {
        const u: number = affectedQueue[cursor]!;
        const tieIds: readonly number[] | undefined = graph.tiesByUnknown.get(
          u,
        );
        if (tieIds !== undefined) {
          for (let i: number = 0; i < tieIds.length; ++i) {
            const tieId: number = tieIds[i]!;
            if (visitedTies.has(tieId)) continue;
            visitedTies.add(tieId);
            for (const member of graph.ties[tieId]!) addUnknown(member);
          }
        }
        if (!visitedHeld.has(u)) {
          visitedHeld.add(u);
          const holders = heldByAll.get(u);
          if (holders !== undefined) {
            for (let i: number = 0; i < holders.length; ++i) {
              const { relation, interval: holdSpan } = holders[i]!;
              if (!meetsTime(holdSpan, violated)) continue;
              for (const member of props.reads.statements[relation]!.reads)
                addUnknown(member);
            }
          }
        }
      }
      const candidates: Set<number> = new Set();
      for (const unknown of affectedUnknowns)
        for (const slot of graph.statementsByUnknown.get(unknown) ?? [])
          candidates.add(graph.statements[slot]!.number);
      for (const number of candidates) {
        if (open.statements.has(number)) continue;
        const one = staging.statements[number]!;
        const { statement } = one;
        if (
          statement.type !== "goal" &&
          statement.type !== "keys" &&
          !(statement.type === "path" && statement.course.type === "points")
        )
          continue;
        const explicitRoots: boolean =
          statement.type === "goal" && statement.roots !== undefined;
        const affects: boolean = props.reads.statements[number]!.may.some(
          ({ body, root, coordinates }): boolean => {
            const rootId: number = roots[body]!;
            for (let i: number = 0; i < coordinates.length; ++i)
              if (affectedUnknowns.has(rootId + 1 + coordinates[i]!))
                return true;
            if (!root || !affectedUnknowns.has(rootId)) return false;
            // A non-root frame statement on a body whose root is decided elsewhere moves its
            // listed joint chain rather than the root; a root-only statement (coordinates empty),
            // explicit root goal, or undecided root genuinely drives the root itself.
            return (
              coordinates.length === 0 ||
              explicitRoots ||
              !byUnknown.get(rootId)?.some((row) => meetsTime(row.interval, violated))
            );
          },
        );
        if (!affects) continue;
        for (const second of targetsOf(number))
          if (second >= violated.start && second <= violated.end)
            targets.push(second);
      }
    }
    const bends: ReturnType<typeof listBends> = listBends(
      props,
      roots,
      affectedUnknowns,
      interval,
    );
    spans.push({
      interval,
      violated,
      violations: Int32Array.from(own),
      statements,
      worst,
      seconds: Float64Array.from(targets.length === 0 ? [worst] : distinctSeconds(targets)),
      ...(bends.length === 0 ? {} : { bends }),
      unknowns,
    });
  }
  return { success: true, value: spans };

  function settle(indexes: readonly number[]): ISpanDraft {
    const own: readonly IFinding[] = indexes.map(
      (index: number): IFinding => findings[index]!,
    );
    const violated = { start: Infinity, end: -Infinity };
    for (const { interval } of own) {
      violated.start = Math.min(violated.start, interval.start);
      violated.end = Math.max(violated.end, interval.end);
    }
    let interval: IAutoMovieMotionInterval = violated;
    const decided = {
      has: (unknown: number, during?: IAutoMovieMotionInterval): boolean => {
        const placements = byUnknown.get(unknown);
        if (!placements) return false;
        if (plan.carried(unknown, violated)) return true;
        if (placedThroughout(unknown, violated)) return true;
        const overlap = during && {
          start: Math.max(during.start, interval.start),
          end: Math.min(during.end, interval.end),
        };
        if (overlap && placedThroughout(unknown, overlap)) return true;
        return placements.some((one) => one.mass &&
          (meetsTime(one.interval, violated) || (overlap !== undefined &&
            one.interval.start <= overlap.start && overlap.end <= one.interval.end)));
      },
    };
    const initialStatements = new Set<number>();
    const points = new Map<number, IAutoMovieMotionInterval>();
    const writable = new Set<number>();
    for (const { statement, reads, writes, interval: affected } of own) {
      if (statement >= 0) initialStatements.add(statement);
      const seeds = statement < 0
        ? (writes ?? reads).flatMap((unknown) => unknownNumbers(roots, unknown))
        : props.reads.statements[statement]!.moves;
      for (const seed of seeds) {
        if (!decided.has(seed, affected)) {
          writable.add(seed);
          continue;
        }
        for (const { relation, interval: span } of heldByAll.get(seed) ?? [])
          if (
            affected.start === affected.end
              ? span.start <= affected.start && affected.end <= span.end
              : span.start < affected.end && affected.start < span.end
          ) {
            initialStatements.add(relation);
            if (affected.start === affected.end) points.set(relation, affected);
          }
      }
    }
    const begin: IOpenSet = { unknowns: writable, statements: initialStatements };
    let open: IOpenSet = grow(decided, interval, begin, points);
    let narrowed = false;
    // The time follows from what is open and what is open from the time, until neither changes the other.
    for (
      let size: number = -1;
      size < open.unknowns.size + open.statements.size;
    ) {
      size = open.unknowns.size + open.statements.size;
      const before: IAutoMovieMotionInterval = interval;
      interval =
        correctionTime(props, plan, byUnknown, violated, own, open, targetsOf);
      if (interval.start === before.start && interval.end === before.end) break;
      if (interval.start > before.start || interval.end < before.end) narrowed = true;
      open = grow(decided, interval, open, points);
    }
    // A met target discovered on the first expansion can shorten the fade.
    // Keep that boundary, but grant no freedom through a row beyond it.
    if (narrowed) open = grow(decided, interval, begin, points);
    return { findings: indexes, violated, interval, open };
  }

}

function rising(a: number, b: number): number {
  return a - b;
}
