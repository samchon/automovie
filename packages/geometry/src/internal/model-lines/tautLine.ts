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
  const touched: (ILineContact | null)[] = stops.map(() => null);
  let known: number = Infinity;
  for (let round: number = 0;; ++round) {
    for (const [i, stop] of stops.entries())
      if (stop.type === "round")
        touched[i] = touchRound(stop, beside(i, -1), beside(i, 1));
    const pieces: (ILineSpan | ILineContact)[] = [];
    let at: IAutoMovieVector3 | null = null;
    let clear: ILineStop.IRound[] | undefined;
    let total: number = 0;
    for (const [i, stop] of stops.entries()) {
      const contact: ILineContact | null = touched[i]!;
      if (stop.type === "round" && !contact) {
        (clear ??= []).push(stop);
        continue;
      }
      const next: IAutoMovieVector3 = stop.type === "point"
        ? stop.at
        : contact!.from;
      if (at) {
        const length: number = distance(at, next);
        pieces.push({
          type: "span",
          from: at,
          to: next,
          length,
          ...(clear && { clear }),
        });
        clear = undefined;
        total += length;
      }
      if (contact) {
        pieces.push(contact);
        total += contact.length;
      }
      at = contact ? contact.to : next;
    }
    if (
      Math.abs(total - known) <= roundingBound(OPERATIONS * pieces.length, total) ||
      round === ROUNDS ||
      total === Infinity
    )
      return { length: total, pieces };
    known = total;
  }

  /** Where the line comes from or goes to beside a body. */
  function beside(index: number, step: 1 | -1): IAutoMovieVector3 {
    for (let i: number = index + step;; i += step) {
      const stop: ILineStop | undefined = stops[i];
      if (!stop)
        throw new RangeError("A line needs an end on both sides of a round body");
      if (stop.type === "point") return stop.at;
      const contact: ILineContact | null = touched[i]!;
      if (contact) return step < 0 ? contact.to : contact.from;
    }
  }
}

/** Rounded operations behind the length of one piece: two tangents, their angles and the distance between them. */
const OPERATIONS: number = 32;

/** Turns after which the length is taken as it stands. Each one shares the error by the square of the radius over the distance. */
const ROUNDS: number = 256;
