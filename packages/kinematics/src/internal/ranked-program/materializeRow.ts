import type { IRankedState } from "./IRankedState";

/**
 * Materialize an implicit single-column row into a dense `Float64Array(size)` on first touch
 * (active-set entry or overlapping Householder reflection), updating column-index and dense-row
 * membership while preserving ascending row order.
 */
export function materializeRow(
  state: IRankedState,
  row: number,
): Float64Array {
  const existing: Float64Array | null = state.rows[row]!;
  if (existing !== null) return existing;
  const entries: Float64Array = new Float64Array(state.size);
  const col: number = state.diagCol[row]!;
  if (col >= 0) {
    entries[col] = state.diagVal[row]!;
    const bucket: number[] = state.diagByCol[col]!;
    const pos: number = bucket.indexOf(row);
    if (pos >= 0) bucket.splice(pos, 1);
  }
  state.rows[row] = entries;
  const dense: number[] = state.denseRows;
  let lo: number = 0;
  let hi: number = dense.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (dense[mid]! < row) lo = mid + 1;
    else hi = mid;
  }
  if (dense[lo] !== row) dense.splice(lo, 0, row);
  return entries;
}
