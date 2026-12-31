import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

import type { IActiveProjectionState } from "./IActiveProjectionState";

/**
 * Extract the chronological active-basis warm-start state from a certified projection
 * solution `x` on CSC constraint matrix `matrix`.
 */
export function extractActiveProjection(
  matrix: AutoMovieGeometrySparseQuadratic.IMatrix,
  x: readonly number[],
  lower: readonly number[],
  upper: readonly number[],
  interior: boolean,
): IActiveProjectionState | null {
  const cols: number = matrix.columns;
  if (cols < 2) return null;
  const prevX: Float64Array = new Float64Array(cols);
  for (let j: number = 0; j < cols; ++j) prevX[j] = x[j]!;
  if (interior) {
    return {
      interior: true,
      prevX,
      activeRows: [],
      activeSides: [],
    };
  }
  const rows: number = matrix.rows;
  const ax: Float64Array = new Float64Array(rows);
  const { start, index, value } = matrix;
  for (let col: number = 0; col < cols; ++col) {
    const xVal: number = x[col]!;
    if (xVal === 0) continue;
    for (let at: number = start[col]!; at < start[col + 1]!; ++at)
      ax[index[at]!] = ax[index[at]!]! + value[at]! * xVal;
  }
  const activeRows: number[] = [];
  const activeSides: (-1 | 1)[] = [];
  for (let r: number = 0; r < rows; ++r) {
    const lo: number = lower[r]!;
    const hi: number = upper[r]!;
    if (lo === hi) continue;
    const v: number = ax[r]!;
    if (hi < Infinity) {
      const scale: number = Math.max(1, Math.abs(hi));
      if (Math.abs(v - hi) <= ACTIVE_EXTRACT_TOL * scale) {
        activeRows.push(r);
        activeSides.push(1);
        continue;
      }
    }
    if (lo > -Infinity) {
      const scale: number = Math.max(1, Math.abs(lo));
      if (Math.abs(v - lo) <= ACTIVE_EXTRACT_TOL * scale) {
        activeRows.push(r);
        activeSides.push(-1);
      }
    }
  }
  if (activeRows.length === 0) return null;
  return {
    interior: false,
    prevX,
    activeRows,
    activeSides,
  };
}

/** Relative slack threshold below which an inequality row is recorded as active. */
const ACTIVE_EXTRACT_TOL: number = 1e-6;
