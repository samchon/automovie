import type { IAutoMovieNumberTable } from "@automovie/interface";

import type { IReading } from "./IReading";

/** Read a table's rows once per reading so repeated lookups do not re-invoke getters. */
export function readTableRows(
  reading: IReading,
  table: IAutoMovieNumberTable,
): IAutoMovieNumberTable["rows"] {
  const cache: WeakMap<IAutoMovieNumberTable, IAutoMovieNumberTable["rows"]> =
    (reading.tableRows ??= new WeakMap());
  let rows: IAutoMovieNumberTable["rows"] | undefined = cache.get(table);
  if (rows === undefined) {
    rows = table.rows;
    cache.set(table, rows);
  }
  return rows;
}
