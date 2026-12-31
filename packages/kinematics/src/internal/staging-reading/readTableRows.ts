import type { IAutoMovieNumberTable } from "@automovie/interface";

import type { IReading } from "./IReading";

/** Read a table's rows once per reading so repeated lookups do not re-invoke getters. */
export function readTableRows(
  reading: IReading,
  table: IAutoMovieNumberTable,
): { readonly rows: IAutoMovieNumberTable["rows"]; positions?: readonly number[] } {
  reading.tableRows ??= new Map();
  const cache: NonNullable<IReading["tableRows"]> = reading.tableRows;
  let entry = cache.get(table);
  if (entry === undefined) {
    entry = { rows: table.rows };
    cache.set(table, entry);
  }
  return entry;
}
