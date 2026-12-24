import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigFollow } from "./IRigFollow";
import type { IRigRow } from "./IRigRow";
import { readRows } from "./readRows";

/**
 * Read one term of a sum without its factor: the coordinate, or what a table gives there, and
 * that times a second coordinate where one is stated.
 */
export function readTerm(
  { coordinates, tables, times }: IAutoMovieResolvedRig.ISum,
  slot: number,
  values: ArrayLike<number>,
): IRigFollow {
  const leader: number = coordinates[slot]!;
  const table: IAutoMovieResolvedRig.IRows | null = tables?.[slot] ?? null;
  const { value, falling, growing }: IRigRow = table === null
    ? { value: values[leader]!, falling: 1, growing: 1 }
    : readRows(table, values[leader]!);
  const other: number = times?.[slot] ?? -1;
  if (other < 0) return { value, slopes: [{ leader, falling, growing }] };
  const by: number = values[other]!;
  return {
    value: value * by,
    slopes: [
      { leader, falling: falling * by, growing: growing * by },
      { leader: other, falling: value, growing: value },
    ],
  };
}
