import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

/**
 * A table's column at a share, linear between the rows that keep the column
 * and held beyond them. Rows must have finite numeric values and strictly
 * increasing shares; this reader does not validate those numeric premises.
 *
 * @param table The table.
 * @param column One of its columns.
 * @param share Finite station share; values outside the retained range are
 *   held at its endpoints.
 * @returns The value at the share.
 * @throws When the table's rows wait for their reading's run, the column is
 *   not the table's, or no row keeps it.
 */
export function humanReferenceOutlinesAt(
  table: IAutoMovieHumanReferenceOutlineTypes.ITable,
  column: string,
  share: number,
): number {
  if (table.rows.length === 0)
    throw new Error(
      `AutoMovieHumanReferenceOutlines: ${table.reading} has not filled its table yet`,
    );
  if (!table.columns.includes(column))
    throw new Error(
      `AutoMovieHumanReferenceOutlines: ${table.reading} has no column ${column}`,
    );
  const rows: readonly IAutoMovieHumanReferenceOutlineTypes.IRow[] =
    table.rows.filter(
      (r: IAutoMovieHumanReferenceOutlineTypes.IRow): boolean =>
        r.values[column] !== undefined,
    );
  if (rows.length === 0)
    throw new Error(
      `AutoMovieHumanReferenceOutlines: ${table.reading} kept no station of column ${column}`,
    );
  function read(r: IAutoMovieHumanReferenceOutlineTypes.IRow): number {
    return r.values[column]!;
  }
  if (share <= rows[0]!.share) return read(rows[0]!);
  for (let i: number = 0; i + 1 < rows.length; i++) {
    const a: IAutoMovieHumanReferenceOutlineTypes.IRow = rows[i]!;
    const b: IAutoMovieHumanReferenceOutlineTypes.IRow = rows[i + 1]!;
    if (share <= b.share)
      return (
        read(a) +
        ((share - a.share) / (b.share - a.share)) * (read(b) - read(a))
      );
  }
  return read(rows[rows.length - 1]!);
}
