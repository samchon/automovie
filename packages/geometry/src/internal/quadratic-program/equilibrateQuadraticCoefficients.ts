import type { IQuadraticData } from "./IQuadraticData";
import type { IQuadraticEdge } from "./IQuadraticEdge";

/**
 * Apply bounded Ruiz L-infinity equilibration rounds to owned data. The
 * optional row scales allow a new right-hand side to replay the same rounded
 * operations.
 *
 * @reference Ruiz (2001), "A Scaling Algorithm to Equilibrate Both Rows and
 *   Columns Norms in Matrices", RAL-TR-2001-034; Clarabel (Goulart & Chen 2024)
 *   default 10 passes with cumulative scale bounds `[1e-4, 1e4]` (dimensionless).
 */
export function equilibrateQuadraticCoefficients(
  program: IQuadraticData,
  rowScales?: Float64Array[],
): IQuadraticData {
  const n: number = program.n;
  const m: number = program.m;
  let edges: IQuadraticEdge[] | undefined;
  if (program.edges !== undefined) {
    const sourceEdges: readonly IQuadraticEdge[] = program.edges;
    edges = new Array<IQuadraticEdge>(sourceEdges.length);
    for (let i: number = 0; i < sourceEdges.length; i++) {
      const edge: IQuadraticEdge = sourceEdges[i]!;
      edges[i] = { row: edge.row, column: edge.column, value: edge.value };
    }
  }
  const p: Float64Array = program.p.slice();
  const q: Float64Array = program.q.slice();
  const b: Float64Array = program.b.slice();
  const values: Float64Array = program.values.slice();
  const d: Float64Array = program.d.slice();
  const e: Float64Array = program.e.slice();
  let c: number = program.c;
  const columns: Int32Array = program.columns;
  const rows: Int32Array = program.rows;
  const dn: Float64Array = new Float64Array(n);
  const en: Float64Array = new Float64Array(m);
  const edgeCount: number = edges !== undefined ? edges.length : 0;

  // Clarabel/OSQP default: 10 Ruiz passes (dimensionless) with cumulative
  // diagonal scaling factors clamped to [1e-4, 1e4] (dimensionless) across all
  // coefficient magnitudes to prevent extreme rescaling.
  for (let pass: number = 0; pass < 10; pass++) {
    dn.set(p);
    if (edgeCount > 0) {
      for (let i: number = 0; i < edgeCount; i++) {
        const edge: IQuadraticEdge = edges![i]!;
        const absVal: number = Math.abs(edge.value);
        dn[edge.column] = Math.max(dn[edge.column]!, absVal);
        dn[edge.row] = Math.max(dn[edge.row]!, absVal);
      }
    }
    en.fill(0);
    for (let column: number = 0; column < n; column++) {
      let colMax: number = dn[column]!;
      const end: number = columns[column + 1]!;
      for (let at: number = columns[column]!; at < end; at++) {
        const value: number = Math.abs(values[at]!);
        colMax = Math.max(colMax, value);
        const row: number = rows[at]!;
        en[row] = Math.max(en[row]!, value);
      }
      dn[column] = colMax;
    }
    // Clamp per-column cumulative scale `d[column] * dn[column]` into [1e-4, 1e4] (dimensionless).
    for (let column: number = 0; column < n; column++)
      dn[column] = Math.max(
        1e-4 / d[column]!,
        Math.min(1e4 / d[column]!, 1 / Math.sqrt(dn[column] || 1)),
      );
    // Clamp per-row cumulative scale `e[row] * en[row]` into [1e-4, 1e4] (dimensionless).
    for (let row: number = 0; row < m; row++)
      en[row] = Math.max(
        1e-4 / e[row]!,
        Math.min(1e4 / e[row]!, 1 / Math.sqrt(en[row] || 1)),
      );
    if (edgeCount > 0) {
      for (let i: number = 0; i < edgeCount; i++) {
        const edge: IQuadraticEdge = edges![i]!;
        edge.value *= dn[edge.row]! * dn[edge.column]!;
      }
    }
    let mean: number = 0;
    let normq: number = 0;
    for (let column: number = 0; column < n; column++) {
      const dc: number = dn[column]!;
      d[column] *= dc;
      p[column] *= dc * dc;
      q[column] *= dc;
      mean += p[column]! / n;
      normq = Math.max(normq, Math.abs(q[column]!));
      const end: number = columns[column + 1]!;
      for (let at: number = columns[column]!; at < end; at++)
        values[at] *= dc * en[rows[at]!]!;
    }
    rowScales?.push(en.slice());
    for (let row: number = 0; row < m; row++) {
      const er: number = en[row]!;
      e[row] *= er;
      b[row] *= er;
    }
    if (mean !== 0 && normq !== 0) {
      const scale: number = Math.max(
        1e-4 / c,
        Math.min(1e4 / c, 1 / Math.max(mean, normq)),
      );
      c *= scale;
      if (edgeCount > 0) {
        for (let i: number = 0; i < edgeCount; i++) edges![i]!.value *= scale;
      }
      for (let column: number = 0; column < n; column++) {
        p[column] *= scale;
        q[column] *= scale;
      }
    }
  }
  return {
    ...program,
    edges,
    p,
    q,
    b,
    values,
    d,
    e,
    c,
  };
}
