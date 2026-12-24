import type { IMomentRow } from "./IMomentRow";

/**
 * Rows that ask for no more than the seconds of the plan before met.
 *
 * Those seconds meet a bound within a slack that is far below the tolerance. Some of
 * them are decided now, so a bound that never gives way would find that slack as a
 * contradiction. A bound that was missed by more was not asked for in that plan and
 * stays as it is.
 *
 * @param before Seconds of the plan before, `null` for the first one.
 */
export function holdRows(
  rows: readonly IMomentRow[],
  before: Float64Array | null,
  tolerance: number,
): readonly IMomentRow[] {
  if (before === null) return rows;
  return rows.map((row: IMomentRow): IMomentRow => {
    if (row.own) return row;
    const span: number = before[row.to] - before[row.from];
    return {
      ...row,
      least: row.least - span <= tolerance
        ? Math.min(row.least, span)
        : row.least,
      most: span - row.most <= tolerance ? Math.max(row.most, span) : row.most,
    };
  });
}
