import type { IEnclosed } from "../motion-measuring/IEnclosed";
import type { IMeasurePredicate } from "../motion-measuring/IMeasurePredicate";

/**
 * By how much several parts are missed together: all of them by the greatest miss among them, any of them by the least one.
 *
 * Because each miss is a share of its own tolerance, metres and newtons are never compared. Both rules keep the order of
 * numbers, so they hold for bounds as for values, and the answers follow the logic of three values: something false decides
 * `all`, something true decides `any`, and what is not known stays so.
 */
export function mixMisses(
  type: Extract<IMeasurePredicate, { readonly of: unknown }>["type"],
  parts: readonly IEnclosed[],
): IEnclosed {
  if (type === "all") {
    let least: number = 0;
    let most: number = 0;
    let first: number = 0;
    let last: number = 0;
    for (let i: number = 0; i < parts.length; ++i) {
      const part: IEnclosed = parts[i]!;
      if (part.least > least) least = part.least;
      if (part.most > most) most = part.most;
      if (part.first > first) first = part.first;
      if (part.last > last) last = part.last;
    }
    return { least, most, first, last };
  }
  let least: number = Infinity;
  let most: number = Infinity;
  let first: number = Infinity;
  let last: number = Infinity;
  for (let i: number = 0; i < parts.length; ++i) {
    const part: IEnclosed = parts[i]!;
    if (part.least < least) least = part.least;
    if (part.most < most) most = part.most;
    if (part.first < first) first = part.first;
    if (part.last < last) last = part.last;
  }
  return { least, most, first, last };
}
