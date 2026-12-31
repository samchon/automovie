import type {
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import { listLeaves } from "../motion-measuring/listLeaves";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { IJudgedWindow } from "./IJudgedWindow";
import type { ILeafPart } from "./ILeafPart";
import { answerMiss } from "./answerMiss";
import { combineMisses } from "./combineMisses";
import { cutWindows } from "./cutWindows";
import { decideWindow } from "./decideWindow";
import { findFirst } from "./findFirst";
import { openLeaves } from "./openLeaves";
import { readParts } from "./readParts";
import { writeOutcome } from "./writeOutcome";

const FALSE: IEnclosed = {
  least: Infinity,
  most: Infinity,
  first: Infinity,
  last: Infinity,
};

/**
 * Tell when a predicate is true.
 *
 * The leaves are asked from the cheapest to the dearest, and each one only over the time in
 * which its answer still changes that of the whole.
 */
export function judgeLeaves(
  { predicate, leaves, interval, first, time }: IPreparedQuestion,
): IAutoMovieJudgement {
  const declared: readonly IPredicateLeaf[] = listLeaves(predicate);
  const numbers: ReadonlyMap<IPredicateLeaf, number> = new Map(
    declared.map((leaf, number) => [leaf, number]),
  );
  const reader = (parts: readonly (ILeafPart | null)[]) => readParts(
    numbers,
    parts,
  );
  const combine = (parts: readonly (ILeafPart | null)[]): IEnclosed => combineMisses(
    predicate,
    reader(parts),
  );
  // What nobody can measure makes nothing true for certain.
  const combineCertain = (parts: readonly (ILeafPart | null)[]): IEnclosed =>
    combineMisses(
      predicate,
      (leaf) => {
        const part: ILeafPart | null | undefined = parts[numbers.get(leaf)!];
        return part?.missing === null && part.local === undefined && part.stalled === undefined
          ? reader(parts)(leaf)
          : FALSE;
      },
    );

  const known: (readonly ILeafPart[])[] = leaves.map(() => []);
  const costs = leaves.map(({ cost }) => cost);
  const order: readonly number[] = [...leaves.keys()].sort(
    (a, b) => costs[a]! - costs[b]! || a - b,
  );
  const ranks = new Int32Array(order.length);
  for (const [rank, index] of order.entries()) ranks[index] = rank;
  let windows = cutWindows(known, interval, combine);
  let pending: readonly ReadonlySet<IPredicateLeaf>[] | undefined;
  for (const number of order) {
    // A skipped leaf changes neither the cuts nor the open branches.
    if (!pending) {
      pending =
        windows.map(({ parts }) => new Set(openLeaves(predicate, reader(parts))));
      if (pending.every((set) => set.size === 0)) break;
    }
    const leaf: IJudgedLeaf = leaves[number]!;
    const needed = pending;
    const open: readonly IAutoMovieMotionInterval[] = joinTimes(
      windows.filter((_, index) => needed[index]!.has(declared[number]!)),
    );
    if (open.length === 0) continue;
    const added: readonly ILeafPart[] = (leaf.follows ? [interval] : open).flatMap(leaf.ask);
    known[number] = added;
    windows = mergeLeafWindows(windows, number, added, combine);
    pending = undefined;
  }

  let found: number | null = first
    ? findFirst(windows, leaves, combineCertain, time)
    : null;
  let shown: readonly IJudgedWindow[] = found === null
    ? windows
    : endAt(windows, found);
  // A true point can stand alone between false components, or at either
  // end of the query. Read the requested side of a jump at the point.
  if (first) {
    const touches = (part: ILeafPart | null | undefined): boolean =>
      part?.touch === true || part?.local !== undefined || part?.stalled !== undefined;
    for (let index = 0; index <= windows.length; ++index) {
      const before = windows[index - 1];
      const after = windows[index];
      const start: number = after?.interval.start ?? interval.end;
      if (found !== null && start >= found) break;
      // An ordinary crossing opens a true window. Its first admissible
      // second still needs the quarter-tolerance refinement in findFirst.
      if (after && answerMiss(after.miss) === true) continue;
      if (!after?.parts.some((part) => part?.interval.start === start && touches(part)) &&
        !before?.parts.some((part) => part?.interval.end === start && touches(part))) continue;
      // A leaf can be skipped over a false component and still matter at
      // the touch. Ask only those that can change the answer at this point.
      const parts: (ILeafPart | null)[] = leaves.map(() => null);
      for (const number of order) {
        const needed = openLeaves(predicate, reader(parts));
        if (!needed.length) break;
        if (!needed.includes(declared[number]!)) continue;
        const leaf = leaves[number]!;
        parts[number] = leaf.follows
          ? after?.parts[number] ?? before?.parts[number] ?? null
          : leaf.enclose(start, start, null);
      }
      const miss: IEnclosed = combineCertain(parts);
      if (answerMiss(miss) !== true) continue;
      found = start;
      shown = [...windows.slice(0, index), { interval: { start, end: start }, parts, miss }];
      break;
    }
  }

  const runs: { readonly key: string; readonly from: number; readonly deciding: readonly number[] }[] = [];
  for (const [index, { miss, parts }] of shown.entries()) {
    const deciding: readonly number[] = decideWindow(predicate, reader(parts), (
      leaf,
    ) => ranks[numbers.get(leaf)!]!)
      .map((leaf) => numbers.get(leaf)!)
      .filter((number) => parts[number] !== null)
      .sort((a, b) => a - b);
    const answer: boolean | null = answerMiss(miss);
    const key: string = JSON.stringify([
      answer,
      deciding,
      answer === null
        ? deciding.map((leaf) => {
            const part: ILeafPart | null | undefined = parts[leaf];
            return part?.local === undefined && part?.stalled === undefined ? part?.missing ?? null : part.interval.start;
          })
        : null,
    ]);
    if (runs.at(-1)?.key !== key) runs.push({ key, from: index, deciding });
  }
  return {
    windows: runs.map(({ from, deciding }, index) =>
      writeOutcome(
        shown.slice(from, runs[index + 1]?.from),
        shown[from - 1]?.parts ?? null,
        leaves,
        deciding,
        time,
      ),
    ),
    first: found,
  };
}

/** A predicate whose leaves are ready to be asked. */
interface IPreparedQuestion {
  readonly predicate: IMeasurePredicate;

  /** One for each leaf of the predicate, in the order of its declaration. */
  readonly leaves: readonly IJudgedLeaf[];

  /** Seconds inside the time of the motion. Equal ends ask for one instant. */
  readonly interval: IAutoMovieMotionInterval;

  /** Whether the first second at which it is true is asked. */
  readonly first: boolean;

  /** The tolerance of time. */
  readonly time: number;
}

function joinTimes(
  windows: readonly IJudgedWindow[],
): readonly IAutoMovieMotionInterval[] {
  const joined: IAutoMovieMotionInterval[] = [];
  for (const { interval } of windows) {
    const before: IAutoMovieMotionInterval | undefined = joined.at(-1);
    if (before?.end === interval.start && interval.start < interval.end)
      joined[joined.length -
      1] = { start: before.start, end: interval.end };
    else joined.push(interval);
  }
  return joined;
}

/** The windows up to a second. The one that holds it is cut there, and one window stays at least. */
function endAt(
  windows: readonly IJudgedWindow[],
  second: number,
): readonly IJudgedWindow[] {
  const [begin] = windows;
  return windows
    .filter((one) => one === begin || one.interval.start < second)
    .map((one) => (one.interval.end <= second ? one : { ...one, interval: { start: one.interval.start, end: second } }));
}

/**
 * Insert one newly evaluated leaf's ordered non-overlapping parts into the existing windows,
 * leaving every untouched window and its combined miss intact.
 */
function mergeLeafWindows(
  windows: readonly IJudgedWindow[],
  leafIndex: number,
  leafParts: readonly ILeafPart[],
  combine: (parts: readonly (ILeafPart | null)[]) => IEnclosed,
): readonly IJudgedWindow[] {
  if (leafParts.length === 0) return windows;
  const out: IJudgedWindow[] = [];
  let pIdx: number = 0;
  for (let wIdx: number = 0; wIdx < windows.length; ++wIdx) {
    const win: IJudgedWindow = windows[wIdx]!;
    const { start: wStart, end: wEnd } = win.interval;
    if (wStart === wEnd) {
      while (pIdx < leafParts.length && leafParts[pIdx]!.interval.end < wStart) ++pIdx;
      const hit: ILeafPart | undefined = leafParts[pIdx];
      if (hit !== undefined && hit.interval.start <= wStart && hit.interval.end >= wEnd) {
        const nextParts: (ILeafPart | null)[] = win.parts.slice();
        nextParts[leafIndex] = hit;
        out.push({ interval: win.interval, parts: nextParts, miss: combine(nextParts) });
      } else out.push(win);
      continue;
    }
    while (pIdx < leafParts.length && leafParts[pIdx]!.interval.end <= wStart) ++pIdx;
    let first: number = pIdx;
    if (first >= leafParts.length || leafParts[first]!.interval.start >= wEnd) {
      out.push(win);
      continue;
    }
    let cursor: number = wStart;
    while (first < leafParts.length && leafParts[first]!.interval.start < wEnd) {
      const part: ILeafPart = leafParts[first]!;
      const pStart: number = Math.max(cursor, part.interval.start);
      const pEnd: number = Math.min(wEnd, part.interval.end);
      if (pStart > cursor) {
        out.push({
          interval: { start: cursor, end: pStart },
          parts: win.parts,
          miss: win.miss,
        });
      }
      if (pEnd > pStart) {
        const nextParts: (ILeafPart | null)[] = win.parts.slice();
        nextParts[leafIndex] = part;
        out.push({
          interval: { start: pStart, end: pEnd },
          parts: nextParts,
          miss: combine(nextParts),
        });
        cursor = pEnd;
      }
      if (part.interval.end <= wEnd) ++first;
      else break;
    }
    if (cursor < wEnd) {
      out.push({
        interval: { start: cursor, end: wEnd },
        parts: win.parts,
        miss: win.miss,
      });
    }
    pIdx = first;
  }
  return out;
}
