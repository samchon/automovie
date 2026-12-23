
import type { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";
import type { IAutoMovieQuadraticConicProgram } from "../../../math/algebra/IAutoMovieQuadraticConicProgram";

/**
 * Expand admitted interval CSC into zero and nonnegative cone form.
 *
 * Equalities come first, then finite upper and lower sides; a lower side
 * negates A and b. The returned mapping rebuilds signed original-row duals.
 * Arrays are copied; `initial` is ignored.
 */
export function createQuadraticConicProgram(
  input: AutoMovieGeometryMath.ISparseQuadraticProgram,
): IAutoMovieQuadraticConicProgram {
  const n: number = input.diagonal.length;
  const count: number = input.lower.length;
  const lowerIn: readonly number[] = input.lower;
  const upperIn: readonly number[] = input.upper;

  let equalities: number = 0;
  let totalRows: number = 0;
  for (let row: number = 0; row < count; row++) {
    const l: number = lowerIn[row]!;
    const u: number = upperIn[row]!;
    if (l === u) {
      equalities++;
      totalRows++;
    } else {
      if (u < QUADRATIC_INFINITY) totalRows++;
      if (l > -QUADRATIC_INFINITY) totalRows++;
    }
  }

  const originalRows: Int32Array = new Int32Array(totalRows);
  const signs: Float64Array = new Float64Array(totalRows);
  const b: Float64Array = new Float64Array(totalRows);
  const upperMap: Int32Array = new Int32Array(count).fill(-1);
  const lowerMap: Int32Array = new Int32Array(count).fill(-1);
  let eqAt: number = 0;
  let ineqAt: number = equalities;
  let normb: number = 0;
  for (let row: number = 0; row < count; row++) {
    const l: number = lowerIn[row]!;
    const u: number = upperIn[row]!;
    if (l === u) {
      upperMap[row] = eqAt;
      originalRows[eqAt] = row;
      signs[eqAt] = 1;
      b[eqAt] = l;
      normb = Math.max(normb, Math.abs(l));
      eqAt++;
    } else {
      if (u < QUADRATIC_INFINITY) {
        upperMap[row] = ineqAt;
        originalRows[ineqAt] = row;
        signs[ineqAt] = 1;
        b[ineqAt] = u;
        normb = Math.max(normb, Math.abs(u));
        ineqAt++;
      }
      if (l > -QUADRATIC_INFINITY) {
        lowerMap[row] = ineqAt;
        originalRows[ineqAt] = row;
        signs[ineqAt] = -1;
        const bound: number = -l;
        b[ineqAt] = bound;
        normb = Math.max(normb, Math.abs(bound));
        ineqAt++;
      }
    }
  }

  const inColumns: readonly number[] = input.columns;
  const inRows: readonly number[] = input.rowIndices;
  const inValues: readonly number[] = input.values;
  const columns: Int32Array = new Int32Array(n + 1);
  let totalEntries: number = 0;
  for (let column: number = 0; column < n; column++) {
    const end: number = inColumns[column + 1]!;
    for (let at: number = inColumns[column]!; at < end; at++) {
      const r: number = inRows[at]!;
      if (upperMap[r] !== -1) totalEntries++;
      if (lowerMap[r] !== -1) totalEntries++;
    }
    if (totalEntries > 0x7fffffff)
      throw new Error("Expanded quadratic matrix exceeds int32 storage.");
    columns[column + 1] = totalEntries;
  }

  const rows: Int32Array = new Int32Array(totalEntries);
  const values: Float64Array = new Float64Array(totalEntries);
  for (let column: number = 0; column < n; column++) {
    const colStart: number = columns[column]!;
    let cursor: number = colStart;
    const end: number = inColumns[column + 1]!;
    for (let at: number = inColumns[column]!; at < end; at++) {
      const r: number = inRows[at]!;
      const v: number = inValues[at]!;
      const uRow: number = upperMap[r]!;
      if (uRow !== -1) {
        rows[cursor] = uRow;
        values[cursor++] = v;
      }
      const lRow: number = lowerMap[r]!;
      if (lRow !== -1) {
        rows[cursor] = lRow;
        values[cursor++] = -v;
      }
    }
    // Insertion sort column slice by conic row ascending (equalities precede inequalities).
    for (let i: number = colStart + 1; i < cursor; i++) {
      const r: number = rows[i]!;
      const v: number = values[i]!;
      let place: number = i;
      while (place > colStart && rows[place - 1]! > r) {
        rows[place] = rows[place - 1]!;
        values[place] = values[place - 1]!;
        place--;
      }
      rows[place] = r;
      values[place] = v;
    }
  }

  const p: Float64Array = new Float64Array(n);
  const q: Float64Array = new Float64Array(n);
  const diagonalIn: readonly number[] = input.diagonal;
  const linearIn: readonly number[] = input.linear;
  let normq: number = 0;
  for (let i: number = 0; i < n; i++) {
    p[i] = diagonalIn[i]!;
    const qi: number = linearIn[i]!;
    q[i] = qi;
    normq = Math.max(normq, Math.abs(qi));
  }

  return {
    n,
    m: totalRows,
    equalities,
    p,
    q,
    b,
    columns,
    rows,
    values,
    originalRows,
    signs,
    d: new Float64Array(n).fill(1),
    e: new Float64Array(totalRows).fill(1),
    c: 1,
    normq,
    normb,
  };
}
