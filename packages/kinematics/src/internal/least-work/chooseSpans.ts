import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { listUnknowns } from "../staging-reading/listUnknowns";
import type { IFinding } from "./IFinding";
import type { IOpenSet } from "./IOpenSet";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import type { IPreparedCheck } from "./IPreparedCheck";
import type { ISpanDraft } from "./ISpanDraft";
import { correctionTime } from "./correctionTime";
import { growOpenSet } from "./growOpenSet";
import { listBends } from "./listBends";
import { meetsTime } from "./meetsTime";
import { prepareGraph } from "./prepareGraph";
import { prepareTargets } from "./prepareTargets";
import { reachEdge } from "./reachEdge";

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
): IAutoMovieStagingResult<readonly IAutoMovieResolvedSpan[]> {
  if (missed.length === 0) return { success: true, value: [] };
  const findings: readonly IFinding[] = missed.map(reachEdge(props));
  const { staging } = props;
  const { roots, index: graph, placed: declared, holders: heldByAll }: IPreparedCheck.IGraph =
    props.prepared?.graph() ?? prepareGraph(props);
  if (!declared.success) return declared;
  // The movement of a common mass decides the roots of its bodies, unless it only shares their weight.
  const placed: readonly IPlacedUnknown[] = [
    ...declared.value,
    ...props.masses.flatMap(({ bodies, interval, leads }): readonly IPlacedUnknown[] =>
      leads === false ? [] : Array.from(bodies, (body: number): IPlacedUnknown => ({ unknown: roots[body]!, interval }))),
  ];

  const targetsOf: ReturnType<typeof prepareTargets> = prepareTargets(props);
  const grow: ReturnType<typeof growOpenSet> = growOpenSet(props, graph, heldByAll);

  let drafts: readonly ISpanDraft[] = findings
    .map((_, index: number): ISpanDraft => settle([index]))
    .filter(({ open }: ISpanDraft): boolean => open.unknowns.size > 0);
  // A joined span may reach others that none of its parts had reached, so it is looked at again until none touch.
  for (let apart: ReadonlySet<ISpanDraft> = new Set(); ;) {
    const count: number = drafts.length;
    const edges: [number, number][] = [];
    for (let one: number = 0; one < count; ++one)
      for (let other: number = one + 1; other < count; ++other)
        // Two that the last look has left apart did not touch then.
        if (!(apart.has(drafts[one]!) && apart.has(drafts[other]!)) && touches(drafts[one]!, drafts[other]!))
          edges.push([one, other]);
    if (edges.length === 0) break;
    apart = new Set(drafts);
    const groups: Map<number, ISpanDraft[]> = new Map();
    for (const [index, group] of AutoMovieGeometryDependency.group(count, edges).entries()) {
      const own: ISpanDraft[] | undefined = groups.get(group);
      if (own === undefined) groups.set(group, [drafts[index]!]);
      else own.push(drafts[index]!);
    }
    drafts = [...groups.values()].map((own: readonly ISpanDraft[]): ISpanDraft => (own.length === 1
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
        for (const one of read.unknowns)
          for (const u of unknownNumbers(roots, one)) addUnknown(u);
        for (const body of read.masses) addBodyAll(body);
        for (const body of read.carried) addUnknown(roots[body]!);
      }
      for (let cursor: number = 0; cursor < affectedQueue.length; ++cursor) {
        const u: number = affectedQueue[cursor]!;
        const tieIds: readonly number[] | undefined = graph.tiesByUnknown.get(u);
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
              for (const one of props.reads.statements[relation]!.unknowns)
                for (const member of unknownNumbers(roots, one))
                  addUnknown(member);
            }
          }
        }
      }
      const placedDuringViolated: ReadonlySet<number> = new Set(
        placed
          .filter((one: IPlacedUnknown): boolean => meetsTime(one.interval, violated))
          .map((one: IPlacedUnknown): number => one.unknown),
      );
      for (let number: number = 0; number < staging.statements.length; ++number) {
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
              !placedDuringViolated.has(rootId)
            );
          },
        );
        if (!affects) continue;
        for (const second of targetsOf(number))
          if (second >= violated.start && second <= violated.end)
            targets.push(second);
      }
    }
    const bends: ReturnType<typeof listBends> = listBends(props, roots, affectedUnknowns, interval);
    spans.push({
      interval,
      violated,
      violations: Int32Array.from(own),
      statements,
      worst,
      seconds: Float64Array.from(targets.length === 0 ? [worst] : new Set(targets)).sort(
        rising,
      ),
      ...(bends.length === 0 ? {} : { bends }),
      unknowns,
    });
  }
  return { success: true, value: spans };

  function settle(indexes: readonly number[]): ISpanDraft {
    const own: readonly IFinding[] = indexes.map(
      (index: number): IFinding => findings[index]!,
    );
    const violated: IAutoMovieMotionInterval = {
      start: Math.min(...own.map((one: IFinding): number => one.interval.start)),
      end: Math.max(...own.map((one: IFinding): number => one.interval.end)),
    };
    const decided: Set<number> = new Set(
      placed
        .filter((one: IPlacedUnknown): boolean => one.holder === undefined && meetsTime(one.interval, violated))
        .map((one: IPlacedUnknown): number => one.unknown),
    );
    // A common mass can decide a carried root while the joints of its holder still move it.
    // Keep the relation traversable even where the root itself cannot open.
    for (const [unknown, list] of heldByAll)
      if (!decided.has(unknown) && isHeldAcross(list, violated, bodyLifeOf(unknown)))
        decided.add(unknown);
    const seeds: readonly number[] = own.flatMap(
      ({ statement, reads }: IFinding): number[] =>
        (statement < 0 ? reads : props.reads.statements[statement]!.may).flatMap(
          (unknown) => unknownNumbers(roots, unknown),
        ),
    );
    const initialStatements: Set<number> = new Set(
      own.map((one: IFinding): number => one.statement).filter(
        (number: number): boolean => number >= 0,
      ),
    );
    for (const seed of seeds) {
      const holders = heldByAll.get(seed);
      if (holders === undefined || !decided.has(seed)) continue;
      for (const { relation, interval: span } of holders)
        if (
          violated.start === violated.end
            ? span.start <= violated.start && violated.end <= span.end
            : span.start < violated.end && violated.start < span.end
        )
          initialStatements.add(relation);
    }
    let interval: IAutoMovieMotionInterval = violated;
    let open: IOpenSet = grow(decided, interval, {
      unknowns: new Set(
        seeds.filter((number: number): boolean => !decided.has(number)),
      ),
      statements: initialStatements,
    });
    // The time follows from what is open and what is open from the time, until neither changes the other.
    for (let size: number = -1; size < open.unknowns.size + open.statements.size;) {
      size = open.unknowns.size + open.statements.size;
      const before: IAutoMovieMotionInterval = interval;
      interval = correctionTime(props, roots, placed, violated, own, open, targetsOf);
      if (interval.start === before.start && interval.end === before.end) break;
      open = grow(decided, interval, open);
    }
    return { findings: indexes, violated, interval, open };
  }

  function bodyLifeOf(unknown: number): IAutoMovieMotionInterval {
    for (let body: number = 0; body < staging.bodies.length; ++body) {
      if (roots[body] === unknown) {
        const { from, to } = staging.bodies[body]!;
        return {
          start: props.schedule.seconds[from]!,
          end: props.schedule.seconds[to]!,
        };
      }
    }
    return { start: props.schedule.seconds[0]!, end: props.schedule.seconds[1]! };
  }
}

/**
 * Whether holding intervals cover `violated` without bordering an unheld phase at its edges.
 * At a handoff boundary adjacent to an unheld rest section, the root must remain open so
 * both sides move together without a seam jump.
 */
function isHeldAcross(
  holders: readonly { readonly interval: IAutoMovieMotionInterval }[],
  violated: IAutoMovieMotionInterval,
  life: IAutoMovieMotionInterval,
): boolean {
  const sorted: readonly IAutoMovieMotionInterval[] = holders
    .map(({ interval }) => interval)
    .filter(({ start, end }) => start < end)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  if (sorted.length === 0) return false;
  const merged: { start: number; end: number }[] = [];
  for (const one of sorted) {
    const last = merged.at(-1);
    if (last !== undefined && one.start <= last.end)
      last.end = Math.max(last.end, one.end);
    else merged.push({ start: one.start, end: one.end });
  }
  return merged.some(
    ({ start, end }) =>
      (start < violated.start || (start === violated.start && violated.start === life.start)) &&
      (violated.end < end || (violated.end === end && violated.end === life.end)),
  );
}

function rising(a: number, b: number): number {
  return a - b;
}

/** Whether two corrections would move one thing at one time. */
function touches(one: ISpanDraft, other: ISpanDraft): boolean {
  if (!meetsTime(one.interval, other.interval)) return false;
  for (const number of one.open.unknowns) if (other.open.unknowns.has(number)) return true;
  return false;
}
