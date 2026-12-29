import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { sameInput } from "./sameInput";

/** Keep the cubic on both sides of the last second read, with its exact origin and length. */
export function samePrefix(
  before: readonly IAutoMovieResolvedPieces[],
  after: readonly IAutoMovieResolvedPieces[],
  until: number,
): boolean {
  if (before === after) return true;
  if (before.length !== after.length) return false;
  const curve = (
    a: IAutoMovieStagedCurve | null,
    b: IAutoMovieStagedCurve | null,
  ): boolean => {
    if (a === b) return true;
    if (!a || !b || a.kind !== b.kind || a.width !== b.width) return false;
    // A still pose may have a single key and no segment to advance through.
    if (a.repeats || b.repeats || a.times.length < 2 || b.times.length < 2)
      return sameInput(a, b);
    const stride: number = 4 * a.width;
    for (let i: number = 0;; ++i) {
      if (
        !Object.is(a.times[i], b.times[i]) ||
        !Object.is(a.times[i + 1], b.times[i + 1])
      )
        return false;
      for (let j: number = stride * i; j < stride * (i + 1); ++j)
        if (!Object.is(a.coefficients[j], b.coefficients[j])) return false;
      if (a.times[i + 1]! > until) return true;
      if (i + 2 === a.times.length || i + 2 === b.times.length)
        return a.times.length === b.times.length && sameInput(a.terminal, b.terminal);
    }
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
