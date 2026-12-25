import type { IMomentRow } from "./IMomentRow";

/** Rows whose bounds gave way by so many seconds, where they may. */
export function giveRows(
  rows: readonly IMomentRow[],
  giving: number,
): readonly IMomentRow[] {
  return rows.map((row: IMomentRow): IMomentRow =>
    row.own
      ? { ...row, least: row.least - giving, most: row.most + giving }
      : row,
  );
}
