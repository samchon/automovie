import type { IRankedState } from "./IRankedState";

/**
 * Materialize an implicit single-column row into a dense `Float64Array(size)` on first touch
 * (active-set entry or overlapping Householder reflection).
 */
export function materializeRow(
  state: IRankedState,
  row: number,
): Float64Array {
  const existing: Float64Array | null = state.rows[row]!;
  if (existing !== null) return existing;
  const entries: Float64Array = new Float64Array(state.size);
  const col: number = state.diagCol[row]!;
  if (col >= 0) entries[col] = state.diagVal[row]!;
  state.rows[row] = entries;
  return entries;
}
