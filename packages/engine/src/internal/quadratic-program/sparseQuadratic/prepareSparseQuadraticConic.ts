import type { AutoMovieEngineSparseQuadratic } from "../../../math/AutoMovieEngineSparseQuadratic";
import type { IQuadraticData } from "../IQuadraticData";
import type { IQuadraticEdge } from "../IQuadraticEdge";
import { prepareKktFactor } from "../prepareKktFactor";
import type { ISparseQuadraticConic } from "./ISparseQuadraticConic";
import { SPARSE_QUADRATIC_EQUALITY } from "./SPARSE_QUADRATIC_EQUALITY";

/**
 * Bind fixed rows first, then each remaining finite inequality side.
 *
 * @param constraints The bound constraint pattern.
 * @param n The variable count.
 * @param edges The off-diagonal Hessian pattern with zero values.
 * @param active The side code of each constraint row.
 * @param m The conic row count.
 * @param equalities The fixed row count.
 * @returns The conic pattern, its CSC source slots and its symbolic factor.
 */
export function prepareSparseQuadraticConic(
  constraints: AutoMovieEngineSparseQuadratic.IMatrix,
  n: number,
  edges: readonly IQuadraticEdge[],
  active: Uint8Array,
  m: number,
  equalities: number,
): ISparseQuadraticConic {
  const count: number = constraints.rows;
  const upperRows: Int32Array = new Int32Array(count).fill(-1);
  const lowerRows: Int32Array = new Int32Array(count).fill(-1);
  const originalRows: Int32Array = new Int32Array(m);
  const signs: Float64Array = new Float64Array(m);
  let equality: number = 0;
  let next: number = equalities;
  for (let row: number = 0; row < count; row++) {
    const sides: number = active[row]!;
    if (sides === SPARSE_QUADRATIC_EQUALITY) {
      upperRows[row] = equality;
      originalRows[equality] = row;
      signs[equality++] = 1;
      continue;
    }
    if (sides & 1) {
      upperRows[row] = next;
      originalRows[next] = row;
      signs[next++] = 1;
    }
    if (sides & 2) {
      lowerRows[row] = next;
      originalRows[next] = row;
      signs[next++] = -1;
    }
  }
  const columns: Int32Array = new Int32Array(n + 1);
  const rows: number[] = [];
  const sources: number[] = [];
  for (let column: number = 0; column < n; column++) {
    for (
      let at: number = constraints.start[column]!;
      at < constraints.start[column + 1]!;
      at++
    ) {
      const row: number = constraints.index[at]!;
      const upper: number = upperRows[row]!;
      const lower: number = lowerRows[row]!;
      if (upper !== -1) {
        rows.push(upper);
        sources.push(at);
      }
      if (lower !== -1) {
        rows.push(lower);
        sources.push(~at);
      }
    }
    columns[column + 1] = rows.length;
  }
  const data: IQuadraticData = {
    n,
    m,
    equalities,
    columns,
    rows: Int32Array.from(rows),
    originalRows,
    signs,
    d: new Float64Array(n).fill(1),
    e: new Float64Array(m).fill(1),
    c: 1,
    edges,
    p: new Float64Array(n),
    q: new Float64Array(n),
    b: new Float64Array(m),
    values: new Float64Array(rows.length),
    normq: 0,
    normb: 0,
  };
  return {
    active,
    data,
    sources: Int32Array.from(sources),
    factor: prepareKktFactor(data),
  };
}
