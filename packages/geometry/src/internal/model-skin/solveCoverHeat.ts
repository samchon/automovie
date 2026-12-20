import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { createQuadraticFactor } from "../quadratic-program/quadraticProgram/createQuadraticFactor";

// With no constraint rows the sparse factor is the screened Laplacian
// itself. Clarabel.rs b6aa0421ec81 tests/basic_unconstrained.rs:6-21,
// src/qdldl/qdldl.rs:116-137. Reuse its factors for every bone.
export function solveCoverHeat(
  diagonal: Float64Array,
  edges: readonly IQuadraticEdge[],
  loads: readonly Float64Array[],
): Float64Array[] {
  const n: number = diagonal.length;
  const empty: Float64Array = new Float64Array(0);
  const solve = createQuadraticFactor({
    n, m: 0, equalities: 0, p: diagonal, edges, q: new Float64Array(n),
    columns: new Int32Array(n + 1), rows: new Int32Array(0), values: empty,
    originalRows: new Int32Array(0), signs: empty, b: empty,
    d: new Float64Array(n).fill(1), e: empty, c: 1, normq: 0, normb: 0,
  }).update(empty);
  if (!solve) throw new RangeError("Cannot factor the cover heat system");
  const residual: Float64Array = new Float64Array(n);
  return loads.map((rhs: Float64Array): Float64Array => {
    const solution = solve(rhs);
    if (!solution) throw new RangeError("Cannot solve for cover influences");
    let norm: number = 0;
    for (let i: number = 0; i < n; ++i) {
      norm = Math.max(norm, Math.abs(rhs[i]!));
      residual[i] = diagonal[i]! * solution[i]! - rhs[i]!;
    }
    for (const { row, column, value } of edges) {
      residual[row]! += value * solution[column]!;
      residual[column]! += value * solution[row]!;
    }
    // Check the original system before clipping. Clarabel.rs b6aa0421ec81
    // src/solver/implementations/default/settings.rs:167-173 and
    // src/solver/core/kktsolvers/direct/quasidef/directldlkktsolver.rs:271-289.
    const limit: number = 1e-12 + 1e-13 * norm;
    for (const value of residual)
      if (!(Math.abs(value) <= limit))
        throw new RangeError(`Cover heat residual ${value} exceeds ${limit}`);
    return solution;
  });
}
