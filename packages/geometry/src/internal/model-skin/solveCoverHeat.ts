import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { createQuadraticFactor } from "../quadratic-program/quadraticProgram/createQuadraticFactor";

/**
 * Solve the heat of a cover for each bone.
 *
 * With no constraint rows the sparse factor is the screened Laplacian
 * itself. Its factors serve every bone.
 *
 * A row is met when it misses by no more than the solve was asked for and what binary64 rounds in
 * it. The second part follows the size of the terms, which a thin triangle makes large.
 *
 * @reference Clarabel.rs `b6aa0421ec81`, `tests/basic_unconstrained.rs:6-21`, `src/qdldl/qdldl.rs:116-137`.
 * @reference Higham, Accuracy and Stability of Numerical Algorithms, 2nd edition, 2002, section 3.1:
 *   the rounding of a sum of `k` products is at most `k u` of the sum of their sizes, to first order.
 */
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
  const sizes: Float64Array = new Float64Array(n);
  const terms: Uint32Array = new Uint32Array(n).fill(1);
  for (const { row, column } of edges) {
    ++terms[row]!;
    ++terms[column]!;
  }
  return loads.map((rhs: Float64Array): Float64Array => {
    const solution = solve(rhs);
    if (!solution) throw new RangeError("Cannot solve for cover influences");
    let norm: number = 0;
    for (let i: number = 0; i < n; ++i) {
      norm = Math.max(norm, Math.abs(rhs[i]!));
      residual[i] = diagonal[i]! * solution[i]! - rhs[i]!;
      sizes[i] = Math.abs(diagonal[i]! * solution[i]!) + Math.abs(rhs[i]!);
    }
    for (const { row, column, value } of edges) {
      residual[row]! += value * solution[column]!;
      residual[column]! += value * solution[row]!;
      sizes[row]! += Math.abs(value * solution[column]!);
      sizes[column]! += Math.abs(value * solution[row]!);
    }
    // Check the original system before clipping. Clarabel.rs b6aa0421ec81
    // src/solver/implementations/default/settings.rs:167-173 and
    // src/solver/core/kktsolvers/direct/quasidef/directldlkktsolver.rs:271-289.
    const asked: number = 1e-12 + 1e-13 * norm;
    for (const [i, value] of residual.entries()) {
      // The solver rounds this row as it measures it, this check rounds it again, each by one more for
      // the load, and the answer itself is rounded once. A unit roundoff is half an epsilon.
      const limit: number = asked + (terms[i]! + 2) * Number.EPSILON * sizes[i]!;
      if (!(Math.abs(value) <= limit))
        throw new RangeError(`Cover heat residual ${value} exceeds ${limit}`);
    }
    return solution;
  });
}
