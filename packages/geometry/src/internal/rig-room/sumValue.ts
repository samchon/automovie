import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { readRows } from "./readRows";

/** The value that `sumOf` gives, for whoever reads no slope of it. */
export function sumValue(
  { coordinates, factors, tables, times }: Pick<IAutoMovieResolvedRig.ISum, "coordinates" | "factors" | "tables" | "times">,
  values: ArrayLike<number>,
): number {
  let value: number = 0;
  for (let slot: number = 0; slot < factors.length; ++slot) {
    const factor: number = factors[slot]!;
    // A term without a share counts for nothing, also where its coordinate has no end.
    if (factor === 0) continue;
    const own: number = values[coordinates[slot]!]!;
    const table: IAutoMovieResolvedRig.IRows | null = tables?.[slot] ?? null;
    const read: number = table === null ? own : readRows(table, own).value;
    const other: number = times?.[slot] ?? -1;
    value += factor * (other < 0 ? read : read * values[other]!);
  }
  return value;
}
