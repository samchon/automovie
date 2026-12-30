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
  const factors: Float64Array = sum.factors;
  const count: number = factors.length;
  // A zero factor still names its leaders, but contributes neither
  // slope nor value, even at a pole of a table or product.
  function inactive(slot: number): IRigFollow {
    const other = sum.times?.[slot] ?? -1;
    const slopes = [{ leader: sum.coordinates[slot]!, falling: 0, growing: 0 }];
    if (other >= 0) slopes.push({ leader: other, falling: 0, growing: 0 });
    return { value: 0, slopes };
  }
  if (count <= 4) {
    const slopes: {
      leader: number;
      falling: number;
      growing: number;
    }[] = [];
    for (let slot: number = 0; slot < count; ++slot) {
      if (slot === without) continue;
      const factor: number = factors[slot]!;
      const read: IRigFollow = factor === 0 ? inactive(slot) : readTerm(sum, slot, values);
      // A term without a share counts for nothing, also where its coordinate has no end.
      if (factor !== 0) value += factor * read.value;
      for (let i: number = 0; i < read.slopes.length; ++i) {
        const { leader, falling, growing } = read.slopes[i]!;
        let existing:
          | { leader: number; falling: number; growing: number }
          | undefined;
        for (let j: number = 0; j < slopes.length; ++j) {
          if (slopes[j]!.leader === leader) {
            existing = slopes[j];
            break;
          }
        }
        if (existing === undefined) {
          slopes.push({
            leader,
            falling: factor * falling,
            growing: factor * growing,
          });
        } else {
          existing.falling += factor * falling;
          existing.growing += factor * growing;
        }
      }
    }
    return { value, slopes };
  }
  const slopes: Map<number, { leader: number; falling: number; growing: number }> =
    new Map();
  for (let slot: number = 0; slot < count; ++slot) {
    if (slot === without) continue;
    const factor: number = factors[slot]!;
    const read: IRigFollow = factor === 0 ? inactive(slot) : readTerm(sum, slot, values);
    if (factor !== 0) value += factor * read.value;
    for (let i: number = 0; i < read.slopes.length; ++i) {
      const { leader, falling, growing } = read.slopes[i]!;
      const before = slopes.get(leader);
      if (before === undefined) {
        slopes.set(leader, {
          leader,
          falling: factor * falling,
          growing: factor * growing,
        });
      } else {
        before.falling += factor * falling;
        before.growing += factor * growing;
      }
    }
  }
  return { value, slopes: [...slopes.values()] };
}
