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

  const rightPoints: (IAutoMovieVector3 | undefined)[] = new Array<
    IAutoMovieVector3 | undefined
  >(count);
  let known: number = Infinity;
  for (let round: number = 0; ; ++round) {
    // Precompute nearest active right neighbor for every stop in O(S).
    let rightActive: IAutoMovieVector3 | undefined;
    for (let i: number = count - 1; i >= 0; --i) {
      rightPoints[i] = rightActive;
      if (!isRound[i]) {
        rightActive = (stops[i] as ILineStop.IPoint).at;
      } else {
        const contact: ILineContact | null = touched[i]!;
        if (contact) rightActive = contact.from;
      }
    }

    // Sweep forward in O(S), carrying nearest active left neighbor.
    let leftActive: IAutoMovieVector3 | undefined;
    for (let i: number = 0; i < count; ++i) {
      if (!isRound[i]) {
        leftActive = (stops[i] as ILineStop.IPoint).at;
        continue;
      }
      const next: IAutoMovieVector3 | undefined = rightPoints[i];
      if (!leftActive || !next)
        throw new RangeError(
          "A line needs an end on both sides of a round body",
        );
      const contact: ILineContact | null = touchRound(
        stops[i] as ILineStop.IRound,
        leftActive,
        next,
      );
      touched[i] = contact;
      if (contact) leftActive = contact.to;
    }

    // Measure total length and detect whether any two active round bodies are coupled.
    let at: IAutoMovieVector3 | null = null;
    let total: number = 0;
    let pieceCount: number = 0;
    let prevWasContact: boolean = false;
    let coupled: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      const contact: ILineContact | null = touched[i]!;
      if (isRound[i]) {
        if (!contact) continue;
        if (prevWasContact) coupled = true;
        if (at) {
          total += distance(at, contact.from);
          ++pieceCount;
        }
        total += contact.length;
        ++pieceCount;
        at = contact.to;
        prevWasContact = true;
      } else {
        const pt: IAutoMovieVector3 = (stops[i] as ILineStop.IPoint).at;
        if (at) {
          total += distance(at, pt);
          ++pieceCount;
        }
        at = pt;
        prevWasContact = false;
      }
    }

    // When no two touched round bodies follow each other without a point between them,
    // round 0 already produced the exact closed-form tangents for every drum.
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
