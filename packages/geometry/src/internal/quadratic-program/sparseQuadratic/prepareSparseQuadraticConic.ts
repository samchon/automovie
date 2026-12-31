import type { AutoMovieGeometrySparseQuadratic } from "../../../math/optimization/AutoMovieGeometrySparseQuadratic";
import type { IQuadraticData } from "../IQuadraticData";
import type { IQuadraticEdge } from "../IQuadraticEdge";
import { prepareKktFactor } from "../prepareKktFactor";
import type { ISparseQuadraticConic } from "./ISparseQuadraticConic";
import { SPARSE_QUADRATIC_EQUALITY } from "./SPARSE_QUADRATIC_EQUALITY";

/**
 * Bind fixed rows first, then each remaining finite inequality side.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the rows without
 * a finite side left out
 * @param constraints The bound constraint pattern.
 * @param n The variable count.
 * @param edges The off-diagonal Hessian pattern with zero values.
 * @param active The side code of each constraint row.
 * @param m The conic row count.
 * @param equalities The fixed row count.
 * @param prepareFactor Retrieve the symbolic factor for the expanded slots.
 * @returns The conic pattern, its CSC source slots and its symbolic factor.
 */
export function prepareSparseQuadraticConic(
  constraints: AutoMovieGeometrySparseQuadratic.IMatrix,
  n: number,
  edges: readonly IQuadraticEdge[],
  active: Uint8Array,
  m: number,
  equalities: number,
  prepareFactor: typeof prepareKktFactor = prepareKktFactor,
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
  const cStart: readonly number[] = constraints.start;
  const cIndex: readonly number[] = constraints.index;
  const columns: Int32Array = new Int32Array(n + 1);
  let total: number = 0;
  let kept: number = 0;
  for (let column: number = 0; column < n; column++) {
    const end: number = cStart[column + 1]!;
    for (let at: number = cStart[column]!; at < end; at++) {
      const row: number = cIndex[at]!;
      if (active[row] !== 0) kept++;
      if (upperRows[row] !== -1) total++;
      if (lowerRows[row] !== -1) total++;
    }
    columns[column + 1] = total;
  }
  const rows: Int32Array = new Int32Array(total);
  const sources: Int32Array = new Int32Array(total);
  // Clarabel.rs b6aa042, default/presolver.rs::reduce_A_b selects the
  // rows with finite sides. Keep each source slot once, even for a box.
  const retained: Int32Array | undefined =
    kept === cIndex.length ? undefined : new Int32Array(kept);
  let slot: number = 0;
  let cursor: number = 0;
  for (let column: number = 0; column < n; column++) {
    const end: number = cStart[column + 1]!;
    for (let at: number = cStart[column]!; at < end; at++) {
      const row: number = cIndex[at]!;
      const upper: number = upperRows[row]!;
      const lower: number = lowerRows[row]!;
      if (retained !== undefined && active[row] !== 0) retained[slot++] = at;
      if (upper !== -1) {
        rows[cursor] = upper;
        sources[cursor++] = at;
      }
      if (lower !== -1) {
        rows[cursor] = lower;
        sources[cursor++] = ~at;
      }
    }
  }
  const data: IQuadraticData = {
    n,
    m,
    equalities,
    columns,
    rows,
    originalRows,
    signs,
    d: new Float64Array(n).fill(1),
    e: new Float64Array(m).fill(1),
    c: 1,
    edges,
    p: new Float64Array(n),
    q: new Float64Array(n),
    b: new Float64Array(m),
    values: new Float64Array(total),
    normq: 0,
    normb: 0,
  };
  return {
    active,
    data,
    sources,
    retained,
    factor: prepareFactor(data),
  };
}
