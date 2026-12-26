import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSpan,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import { listUnknowns } from "../staging-reading/listUnknowns";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import type { IFinding } from "./IFinding";
import type { IOpenSet } from "./IOpenSet";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import type { ISpanDraft } from "./ISpanDraft";
import { correctionTime } from "./correctionTime";
import { growOpenSet } from "./growOpenSet";
import { meetsTime } from "./meetsTime";
import { placedUnknowns } from "./placedUnknowns";
import { priceSpan } from "./priceSpan";
import { statementInterval } from "./statementInterval";
import { targetSeconds } from "./targetSeconds";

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
  findings: readonly IFinding[],
): IAutoMovieStagingResult<readonly IAutoMovieResolvedSpan[]> {
  if (findings.length === 0) return { success: true, value: [] };
  const { staging } = props;
  const roots: Int32Array = numberUnknowns(staging);
  const found = placedUnknowns(props, roots);
  if (!found.success) return found;
  const placed: readonly IPlacedUnknown[] = found.value;
  const graph: growOpenSet.IIndex = growOpenSet.prepare(props, roots);
  const heldByAll: Map<number, { readonly relation: number; readonly interval: IAutoMovieMotionInterval }[]> = new Map();
  for (const one of placed) {
    if (one.holder === undefined) continue;
    let list = heldByAll.get(one.unknown);
    if (list === undefined) {
      list = [];
      heldByAll.set(one.unknown, list);
    }
    list.push({ relation: one.holder, interval: one.interval });
  }

  const drafts: ISpanDraft[] = [];
  for (let index: number = 0; index < findings.length; ++index) {
    let draft: ISpanDraft = settle([index]);
    if (draft.open.unknowns.size === 0) continue;
    for (let other: number = 0; other < drafts.length; ) {
      if (!touches(draft, drafts[other]!)) ++other;
      else {
        // A joined span may reach others that neither of both had reached.
        draft =
          settle([...draft.findings, ...drafts.splice(other, 1)[0]!.findings].sort(rising));
        other = 0;
      }
    }
    drafts.push(draft);
  }
  drafts.sort(
    (a: ISpanDraft, b: ISpanDraft): number => a.interval.start - b.interval.start || a.findings[0]! - b.findings[0]!,
  );

  const spans: IAutoMovieResolvedSpan[] = [];
  for (const { findings: own, violated, interval, open } of drafts) {
    const unknowns: readonly IAutoMovieResolvedPart.IUnknown[] = listUnknowns(
      roots,
      open.unknowns,
    );
    const wrong: readonly IFinding[] = own.map(
      (index: number): IFinding => findings[index]!,
    );
    const price = priceSpan(props, unknowns, open, wrong, interval);
    if (!price.success) return price;
    const statements: Int32Array = Int32Array.from(open.statements).sort(
      rising,
    );
    const { worst } = wrong.reduce(
      (a: IFinding, b: IFinding): IFinding => (b.weight > a.weight ? b : a),
    );
    const targets: number[] = Array.from(statements)
      .flatMap((number: number): readonly number[] => targetSeconds(props, staging.statements[number]!, number))
      .filter((second: number): boolean => second >= violated.start && second <= violated.end);
    // Include target moments of goals, keys, and point paths acting on coordinates or attachment
    // chains read by this span (including transitive holders, rig couplings, and mass/carried
    // dependencies of its open statements), without admitting unrelated limbs of the same body.
    if (statements.length > 0) {
      const affectedUnknowns: Set<number> = new Set(open.unknowns);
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
        for (const second of targetSeconds(props, one, number))
          if (second >= violated.start && second <= violated.end)
            targets.push(second);
      }
    }
    // Include ramp corners and bounded wave/key bends of overlapping coordinate additions on
    // open unknowns so span refinement can track overlaid waves without exhausting HALVINGS.
    for (const one of staging.statements) {
      if (one.statement.type !== "addition") continue;
      const affectsOpen: boolean = one.coordinates.some((use) =>
        Array.from(use.coordinates).some((coord) =>
          open.unknowns.has(roots[use.body]! + 1 + coord),
        ),
      );
      if (!affectsOpen) continue;
      const addSpan: IAutoMovieMotionInterval | null = statementInterval(
        one,
        props.schedule,
      );
      if (addSpan === null || !meetsTime(addSpan, violated)) continue;
      const pushIn = (second: number): void => {
        if (second >= violated.start && second <= violated.end)
          targets.push(second);
      };
      const { start: aStart, end: aEnd } = addSpan;
      const { ramp, law } = one.statement;
      pushIn(aStart);
      pushIn(aEnd);
      if (ramp > 0 && aStart + ramp < aEnd) {
        pushIn(aStart + ramp);
        pushIn(aEnd - ramp);
      }
      if (law.type === "keys") {
        for (const m of one.moments) pushIn(props.schedule.seconds[m]!);
      } else if (
        law.type === "wave" &&
        typeof law.period === "number" &&
        law.period > 0
      ) {
        const half: number = law.period / 2;
        const firstStep: number = Math.max(
          1,
          Math.ceil((Math.max(aStart, violated.start) - aStart) / half),
        );
        const lastStep: number = Math.min(
          firstStep + MAX_ADDITION_BENDS - 1,
          Math.floor((Math.min(aEnd, violated.end) - aStart) / half),
        );
        for (let k: number = firstStep; k <= lastStep; ++k)
          pushIn(aStart + k * half);
      }
    }
    spans.push({
      interval,
      violated,
      violations: Int32Array.from(own),
      statements,
      worst,
      seconds: Float64Array.from(targets.length === 0 ? [worst] : new Set(targets)).sort(
        rising,
      ),
      price: price.value,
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
    const fixedDecided: ReadonlySet<number> = new Set(
      placed
        .filter((one: IPlacedUnknown): boolean => one.holder === undefined && meetsTime(one.interval, violated))
        .map((one: IPlacedUnknown): number => one.unknown),
    );
    const decided: Set<number> = new Set(fixedDecided);
    const heldBy: Map<number, readonly { readonly relation: number; readonly interval: IAutoMovieMotionInterval }[]> = new Map();
    for (const [unknown, list] of heldByAll) {
      if (fixedDecided.has(unknown)) continue;
      heldBy.set(unknown, list);
      if (isHeldAcross(list, violated, bodyLifeOf(unknown)))
        decided.add(unknown);
    }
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
      const holders = heldBy.get(seed);
      if (holders === undefined || !decided.has(seed)) continue;
      for (const { relation, interval: span } of holders)
        if (
          violated.start === violated.end
            ? span.start <= violated.start && violated.end <= span.end
            : span.start < violated.end && violated.start < span.end
        )
          initialStatements.add(relation);
    }
    let open: IOpenSet = {
      unknowns: new Set(
        seeds.filter((number: number): boolean => !decided.has(number)),
      ),
      statements: initialStatements,
    };
    let interval: IAutoMovieMotionInterval = violated;
    for (
      let size: number = -1;
      size < open.unknowns.size + open.statements.size;
    ) {
      size = open.unknowns.size + open.statements.size;
      open = growOpenSet(props, roots, decided, interval, open, graph, heldBy);
      interval = correctionTime(props, roots, placed, violated, own, open);
      open = growOpenSet(props, roots, decided, interval, open, graph, heldBy);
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

/** Maximum number of wave half-period seed knots added per overlapping coordinate addition. */
const MAX_ADDITION_BENDS: number = 64;

function rising(a: number, b: number): number {
  return a - b;
}

/** Whether two corrections would move one thing at one time. */
function touches(one: ISpanDraft, other: ISpanDraft): boolean {
  return meetsTime(one.interval, other.interval) &&
    [...one.open.unknowns].some((
    number: number,
  ): boolean => other.open.unknowns.has(number));
}
