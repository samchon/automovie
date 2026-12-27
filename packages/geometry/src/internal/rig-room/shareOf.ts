import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { readRows } from "./readRows";
import { readTerm } from "./readTerm";

/**
 * How much a sum grows for one unit of a coordinate while all others stay, and what is left of it
 * where that coordinate is 0.
 *
 * A coordinate may stand in several terms, by its own value, times another one, or as what
 * multiplies one. All of them count.
 *
 * @returns `null` where the sum is no straight line of the coordinate, because a table reads it or
 *   a term multiplies it by itself.
 */
export function shareOf(
  sum: IAutoMovieResolvedRig.ISum,
  coordinate: number,
  values: ArrayLike<number>,
): { readonly share: number; readonly rest: number } | null {
  const { coordinates, factors, tables, times } = sum;
  let [share, rest]: [number, number] = [0, 0];
  for (let slot: number = 0; slot < factors.length; ++slot) {
    const factor: number = factors[slot]!;
    // A term without a share counts for nothing, also where its coordinate has no end.
    if (factor === 0) continue;
    const table: IAutoMovieResolvedRig.IRows | null = tables?.[slot] ?? null;
    const other: number = times?.[slot] ?? -1;
    const own: number = coordinates[slot]!;
    if (own === coordinate) {
      if (table !== null || other === coordinate) return null;
      share += other < 0 ? factor : factor * values[other]!;
    } else if (other === coordinate)
      share +=
        factor * (table === null ? values[own]! : readRows(table, values[own]!).value);
    else rest += factor * readTerm(sum, slot, values).value;
  }
  return { share, rest };
}
