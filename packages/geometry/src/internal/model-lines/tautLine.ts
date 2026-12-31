import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundingBound } from "../scalar-arithmetic/roundingBound";
import { distance } from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";
import type { ILineSpan } from "./ILineSpan";
import type { ILineStop } from "./ILineStop";
import type { ITautLine } from "./ITautLine";
import { touchRound } from "./touchRound";

/**
 * Lay the shortest line that passes its stops in order, the first and last of which are points.
 *
 * One body between two points has a closed answer. Bodies that follow each other are laid in
 * turn between the places at which the line leaves the one before and meets the one after,
 * until its length stands, which each turn brings nearer to the shortest.
 */
export function tautLine(stops: readonly ILineStop[]): ITautLine {
  const count: number = stops.length;
  const isRound: Uint8Array = new Uint8Array(count);
  let roundCount: number = 0;
  for (let i: number = 0; i < count; ++i) {
    if (stops[i]!.type === "round") {
      isRound[i] = 1;
      ++roundCount;
    }
  }
  const touched: (ILineContact | null)[] = new Array<ILineContact | null>(
    count,
  ).fill(null);
  if (roundCount === 0) return buildResult(stops, isRound, touched);

  // Split stops into contiguous runs of round bodies separated by fixed points.
  // A single-body run has fixed neighbours on both sides, so round 0 produces its exact answer.
  interface IRoundRun {
    readonly leftPoint: IAutoMovieVector3;
    readonly rightPoint: IAutoMovieVector3;
    readonly start: number;
    readonly end: number; // inclusive
    readonly spanIndex: number; // index into segment lengths
  }
  const runs: IRoundRun[] = [];
  let idx: number = 0;
  while (idx < count) {
    if (!isRound[idx]) {
      ++idx;
      continue;
    }
    const start: number = idx;
    while (idx < count && isRound[idx]) ++idx;
    const end: number = idx - 1;
    if (start === 0 || idx >= count)
      throw new RangeError(
        "A line needs an end on both sides of a round body",
      );
    runs.push({
      leftPoint: (stops[start - 1] as ILineStop.IPoint).at,
      rightPoint: (stops[idx] as ILineStop.IPoint).at,
      start,
      end,
      spanIndex: runs.length,
    });
  }

  // Precompute settled lengths for fixed point-to-point segments and isolated single-body runs
  // while keeping exact left-to-right summation order for the global stop decision.
  const multiRuns: IRoundRun[] = [];
  const runSettled: Uint8Array = new Uint8Array(runs.length);
  for (let r: number = 0; r < runs.length; ++r) {
    const run: IRoundRun = runs[r]!;
    if (run.start === run.end) {
      touched[run.start] = touchRound(
        stops[run.start] as ILineStop.IRound,
        run.leftPoint,
        run.rightPoint,
      );
      runSettled[r] = 1;
    } else {
      multiRuns.push(run);
    }
  }
  if (multiRuns.length === 0) return buildResult(stops, isRound, touched);

  const rightPoints: (IAutoMovieVector3 | undefined)[] = new Array<
    IAutoMovieVector3 | undefined
  >(count);
  // Precompute static piece lengths (each fixed point-to-point span and settled single-body run)
  // in exact index order so every round sums in bit-identical left-to-right order without
  // re-touching settled bodies.
  const runByStart: Map<number, number> = new Map();
  for (let r: number = 0; r < runs.length; ++r) runByStart.set(runs[r]!.start, r);
  const settledRunPieces: (readonly number[] | null)[] = new Array<readonly number[] | null>(
    runs.length,
  ).fill(null);
  for (let r: number = 0; r < runs.length; ++r) {
    if (!runSettled[r]) continue;
    const run: IRoundRun = runs[r]!;
    const contact: ILineContact | null = touched[run.start]!;
    settledRunPieces[r] = contact
      ? [distance(run.leftPoint, contact.from), contact.length, distance(contact.to, run.rightPoint)]
      : [distance(run.leftPoint, run.rightPoint)];
  }
  // Precompute direct point-to-point spans (where both i-1 and i are points).
  const fixedEdgeLengths: Float64Array = new Float64Array(count);
  for (let i: number = 1; i < count; ++i) {
    if (!isRound[i - 1] && !isRound[i]) {
      fixedEdgeLengths[i] = distance(
        (stops[i - 1] as ILineStop.IPoint).at,
        (stops[i] as ILineStop.IPoint).at,
      );
    }
  }

  // A body's contact follows from the places on either side of it alone. Keep
  // them, so a turn lays again only the bodies next to a contact that moved.
  const lefts: (IAutoMovieVector3 | undefined)[] = new Array<IAutoMovieVector3 | undefined>(count);
  const rights: (IAutoMovieVector3 | undefined)[] = new Array<IAutoMovieVector3 | undefined>(count);
  const stays = (before: IAutoMovieVector3, now: IAutoMovieVector3): boolean =>
    Object.is(before.x, now.x) && Object.is(before.y, now.y) && Object.is(before.z, now.z);

  let known: number = Infinity;
  for (let round: number = 0; ; ++round) {
    // Only sweep connected multi-body runs; isolated single bodies never move again.
    for (let m: number = 0; m < multiRuns.length; ++m) {
      const run: IRoundRun = multiRuns[m]!;
      let rightActive: IAutoMovieVector3 = run.rightPoint;
      for (let i: number = run.end; i >= run.start; --i) {
        rightPoints[i] = rightActive;
        const contact: ILineContact | null = touched[i]!;
        if (contact) rightActive = contact.from;
      }
      let leftActive: IAutoMovieVector3 = run.leftPoint;
      for (let i: number = run.start; i <= run.end; ++i) {
        const right: IAutoMovieVector3 = rightPoints[i]!;
        if (
          lefts[i] === undefined ||
          !stays(lefts[i]!, leftActive) ||
          !stays(rights[i]!, right)
        ) {
          touched[i] = touchRound(stops[i] as ILineStop.IRound, leftActive, right);
          lefts[i] = leftActive;
          rights[i] = right;
        }
        const contact: ILineContact | null = touched[i]!;
        if (contact) leftActive = contact.to;
      }
    }

    // Sum lengths in exact original left-to-right order so the stopping decision is bit-identical.
    let total: number = 0;
    let pieceCount: number = 0;
    let coupled: boolean = false;
    let i: number = 0;
    while (i < count) {
      if (!isRound[i]) {
        if (i > 0 && !isRound[i - 1]) {
          total += fixedEdgeLengths[i]!;
          ++pieceCount;
        }
        ++i;
        continue;
      }
      const r: number = runByStart.get(i)!;
      const run: IRoundRun = runs[r]!;
      const settled: readonly number[] | null = settledRunPieces[r]!;
      if (settled !== null) {
        for (let p: number = 0; p < settled.length; ++p) {
          total += settled[p]!;
          ++pieceCount;
        }
      } else {
        let at: IAutoMovieVector3 = run.leftPoint;
        let prevWasContact: boolean = false;
        for (let k: number = run.start; k <= run.end; ++k) {
          const contact: ILineContact | null = touched[k]!;
          if (!contact) continue;
          if (prevWasContact) coupled = true;
          total += distance(at, contact.from);
          ++pieceCount;
          total += contact.length;
          ++pieceCount;
          at = contact.to;
          prevWasContact = true;
        }
        total += distance(at, run.rightPoint);
        ++pieceCount;
      }
      i = run.end + 2; // skip the closing point of this run (already summed into it)
    }

    if (
      !coupled ||
      Math.abs(total - known) <= roundingBound(OPERATIONS * pieceCount, total) ||
      round === ROUNDS ||
      total === Infinity
    )
      return buildResult(stops, isRound, touched);
    known = total;
  }
}

function buildResult(
  stops: readonly ILineStop[],
  isRound: Uint8Array,
  touched: readonly (ILineContact | null)[],
): ITautLine {
  const pieces: (ILineSpan | ILineContact)[] = [];
  let at: IAutoMovieVector3 | null = null;
  let clear: ILineStop.IRound[] | undefined;
  let total: number = 0;
  for (let i: number = 0; i < stops.length; ++i) {
    const contact: ILineContact | null = touched[i]!;
    if (isRound[i] && !contact) {
      (clear ??= []).push(stops[i] as ILineStop.IRound);
      continue;
    }
    const next: IAutoMovieVector3 = isRound[i]
      ? contact!.from
      : (stops[i] as ILineStop.IPoint).at;
    if (at) {
      const len: number = distance(at, next);
      pieces.push({
        type: "span",
        from: at,
        to: next,
        length: len,
        ...(clear && { clear }),
      });
      clear = undefined;
      total += len;
    }
    if (contact) {
      pieces.push(contact);
      total += contact.length;
    }
    at = contact ? contact.to : next;
  }
  return { length: total, pieces };
}

/** Rounded operations behind the length of one piece: two tangents, their angles and the distance between them. */
const OPERATIONS: number = 32;

/** Turns after which the length is taken as it stands. Each one shares the error by the square of the radius over the distance. */
const ROUNDS: number = 256;
