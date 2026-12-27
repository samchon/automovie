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
      (leaf) => (parts[numbers.get(leaf)!]?.missing === null
        ? reader(parts)(leaf)
        : FALSE),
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
    known[number] = (leaf.follows ? [interval] : open).flatMap(leaf.ask);
    windows = cutWindows(known, interval, combine);
    pending = undefined;
  }

  const found: number | null = first
    ? findFirst(windows, leaves, combineCertain, time)
    : null;
  const shown: readonly IJudgedWindow[] = found === null
    ? windows
    : endAt(windows, found);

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
        ? deciding.map((leaf) => parts[leaf]?.missing ?? null)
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
