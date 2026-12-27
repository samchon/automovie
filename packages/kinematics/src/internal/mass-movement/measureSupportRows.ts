import {
  AutoMovieGeometryMath,
  type AutoMovieGeometrySparseQuadratic as Quadratic,
} from "@automovie/geometry";

/**
 * Sum the violations of the support rows in units of each row's length.
 * Return null when the solution misses any original row beyond the solver's margin.
 */
export function measureSupportRows(
  matrix: Quadratic.IMatrix,
  x: readonly number[],
  lower: readonly number[],
  upper: readonly number[],
): number | null {
  const ax: Float64Array = new Float64Array(matrix.rows);
  const rowMax: Float64Array = new Float64Array(matrix.rows);
  const { start, index, value } = matrix;
  for (let col: number = 0; col < matrix.columns; ++col) {
    const xVal: number = x[col]!;
    for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
      const r: number = index[at]!;
      const a: number = value[at]!;
      const absA: number = Math.abs(a);
      if (absA > rowMax[r]!) rowMax[r] = absA;
      if (xVal === 0) continue;
      // Catch overflow in the row product before another term can cancel it.
      const sum = ax[r]! + a * xVal;
      if (AutoMovieGeometryMath.overflowsBinary64(sum)) return null;
      ax[r] = sum;
    }
  }
  const rowNormSq: Float64Array = new Float64Array(matrix.rows);
  for (let col: number = 0; col < matrix.columns; ++col) {
    for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
      const r: number = index[at]!;
      const mVal: number = rowMax[r]!;
      if (mVal > 0) {
        const s: number = value[at]! / mVal;
        rowNormSq[r] = rowNormSq[r]! + s * s;
      }
    }
  }
  let rowViolSum: number = 0;
  for (let row: number = 0; row < matrix.rows; ++row) {
    const v: number = ax[row]!;
    const lo: number = lower[row]!;
    const hi: number = upper[row]!;
    const mVal: number = rowMax[row]!;
    const boundScale: number = Math.max(
      lo > -Infinity ? Math.abs(lo) : 0,
      hi < Infinity ? Math.abs(hi) : 0,
    );
    if (mVal === 0) {
      // Dimensionless binary64 zero-row feasibility floor (~50 * EPSILON) on scaled bounds.
      if (lo <= 1e-14 && hi >= -1e-14) continue;
      return null;
    }
    // IEEE 754 binary64 subnormal safety floor (`1e-290`) preventing underflow in `rowNorm`.
    if (mVal < 1e-290) return null;
    const rowNorm: number = mVal * Math.sqrt(rowNormSq[row]!);
    // Recovering the row length from scaled entries can overflow.
    if (rowNorm === Infinity) return null;
    const geomScale: number = Math.max(rowNorm, boundScale);
    // Dimensionless Clarabel primal feasibility verification margin (1e-7 of scaled row/bound norm).
    const tol: number = 1e-7 * geomScale;
    if (v >= lo - tol && v <= hi + tol) {
      const miss = v < lo ? lo - v : v > hi ? v - hi : 0;
      if (miss > 0) rowViolSum += miss / rowNorm;
    } else return null;
  }
  // Dividing by a small row length can overflow the total.
  return rowViolSum === Infinity ? null : rowViolSum;
}
