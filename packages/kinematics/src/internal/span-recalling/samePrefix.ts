import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IReplay } from "./IReplay";
import { sameInput } from "./sameInput";

/** Keep the cubic on both sides of the last second read, with its exact origin and length. */
export function samePrefix(
  before: readonly IAutoMovieResolvedPieces[],
  after: readonly IAutoMovieResolvedPieces[],
  until: number,
  prefixes?: IPrefixTable,
): boolean {
  if (before === after) return true;
  if (before.length !== after.length) return false;
  const curve = (
    a: IAutoMovieStagedCurve | null,
    b: IAutoMovieStagedCurve | null,
  ): boolean => {
    if (a === b) return true;
    if (!a || !b || a.kind !== b.kind || a.width !== b.width) return false;
    const first = prefixes?.get(a);
    let known = first?.other === b ? first : first?.alternatives?.get(b);
    if (known === undefined) {
      known = { other: b, next: 0, until: -Infinity };
      if (first) (first.alternatives ??= new Map()).set(b, known);
      else prefixes?.set(a, known);
    }
    // The last compared end is open. A request right there must read
    // the outgoing cubic as well, or the terminal value at the last knot.
    if (until < known.until) return true;
    if (known.rest !== undefined) return known.rest;
    // A still pose may have a single key and no segment to advance through.
    if (a.repeats || b.repeats || a.times.length < 2 || b.times.length < 2) {
      known.rest = sameInput(a, b);
      return known.rest;
    }
    const stride: number = 4 * a.width;
    while (known.next + 1 < a.times.length && known.next + 1 < b.times.length) {
      const i: number = known.next;
      if (
        !Object.is(a.times[i], b.times[i]) ||
        !Object.is(a.times[i + 1], b.times[i + 1])
      ) {
        known.rest = false;
        return false;
      }
      for (let j: number = stride * i; j < stride * (i + 1); ++j)
        if (!Object.is(a.coefficients[j], b.coefficients[j])) {
          known.rest = false;
          return false;
        }
      known.until = a.times[++known.next]!;
      if (until < known.until) return true;
    }
    known.rest = a.times.length === b.times.length && sameInput(a.terminal, b.terminal);
    return known.rest;
  };
  return before.every((one, index) => {
    const other: IAutoMovieResolvedPieces = after[index]!;
    return one === other || (one.body === other.body && one.holder === other.holder &&
      sameInput(one.interval, other.interval) && sameInput(one.parted, other.parted) &&
      sameInput(one.still, other.still) && curve(one.place, other.place) &&
      curve(one.attitude, other.attitude) && one.coordinates.length === other.coordinates.length &&
      one.coordinates.every((own, slot) => curve(own, other.coordinates[slot]!)));
  });
}

/** A comparison needs lookup and insertion only during this play. */
interface IPrefixTable {
  get(curve: IAutoMovieStagedCurve): IReplay.IPrefix | undefined;
  set(curve: IAutoMovieStagedCurve, prefix: IReplay.IPrefix): void;
}
