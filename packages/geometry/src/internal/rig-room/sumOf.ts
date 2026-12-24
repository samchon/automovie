import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigFollow } from "./IRigFollow";
import { readTerm } from "./readTerm";

/**
 * The value of a weighted sum of coordinates, with its slope by each of them once.
 *
 * @param without Slot of a term that is left out, -1 for none.
 */
export function sumOf(
  sum: IAutoMovieResolvedRig.ISum,
  values: ArrayLike<number>,
  without: number = -1,
): IRigFollow {
  let value: number = 0;
  const slopes: Map<number, IRigFollow.ISlope> = new Map();
  for (const [slot, factor] of sum.factors.entries()) {
    if (slot === without) continue;
    const read: IRigFollow = readTerm(sum, slot, values);
    // A term without a share counts for nothing, also where its coordinate has no end.
    if (factor !== 0) value += factor * read.value;
    for (const { leader, falling, growing } of read.slopes) {
      const before: IRigFollow.ISlope | undefined = slopes.get(leader);
      slopes.set(leader, {
        leader,
        falling: (before?.falling ?? 0) + factor * falling,
        growing: (before?.growing ?? 0) + factor * growing,
      });
    }
  }
  return { value, slopes: [...slopes.values()] };
}
