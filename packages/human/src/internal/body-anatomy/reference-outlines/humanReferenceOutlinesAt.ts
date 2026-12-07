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
 * @evidence contracts/common.md#principled-implementation Filters retained cells, holds the first/last value outside their range and uses affine interpolation between finite, strictly ordered station rows.
 * @evidence contracts/common.md#clear-and-simple-design One scalar reader serves all tables and reports absent tables, undeclared columns and columns with no observations.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Fills no source cell and has no person, fixture, curve-fit or expected-output branch; interpolation remains a derived value.
 * @evidence contracts/common.md#meaningful-documentation States interpolation, endpoint holding, numeric premises and the three unavailable-data errors.
 * @evidence contracts/performance.md#efficient-algorithms For c declared columns and n rows, membership plus filtering and a retained-row scan cost O(c+n) time and O(n) temporary references; small literal tables need no index or persistent cache.
 * @evidence contracts/performance.md#reuse-equivalent-work All callers read the same module tables, while each column/share lookup is call-local; no cache assumes equivalent tables or hides mutable input changes.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The filtered array and row references live only during this call; a scalar result retains no table, figure or source pack.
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
