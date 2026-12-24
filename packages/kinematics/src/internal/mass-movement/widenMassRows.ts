import type { IMassRow } from "./IMassRow";

/**
 * Widen the rows of one kind so that they can hold.
 *
 * @param excess What they need, in the unit of their sums.
 */
export function widenMassRows(
  rows: readonly IMassRow[],
  states: IMassRow["states"],
  excess: number,
): readonly IMassRow[] {
  return rows.map((row) => {
    if (row.states !== states) return row;
    const more: number = excess + ROUNDING * row.unit;
    return { ...row, lower: row.lower - more, upper: row.upper + more };
  });
}

/** Part of the size of a row by which it is widened beside what it needs, as the solver rounds. */
const ROUNDING: number = 1e-6;
