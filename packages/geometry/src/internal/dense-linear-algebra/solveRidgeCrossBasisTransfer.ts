import { prepareDenseCholesky } from "./prepareDenseCholesky";

/**
 * Solve the regularized cross-basis linear transfer
 * `(T^T T + lambda I_{targetCols}) M = T^T S` in `float64` via dense Cholesky,
 * returning row-major `targetCols x sourceCols` matrix `M`, or `null` if the
 * regularized normal matrix is not positive definite.
 *
 * Uses the exact `targetCols x targetCols` identity damping `lambda I` (never
 * rectangular `eye(rows, cols)`).
 *
 * @reference [GNM](https://github.com/google/GNM): the regularized transfer between two
 * bases,
 * `gnm/shape/conversion/openxr/openxr_to_pca/expression_basis_conversion.py:24-47` at
 * 786bc242b0c3 (Apache-2.0)
 */
export function solveRidgeCrossBasisTransfer(
  source: Float64Array,
  target: Float64Array,
  rows: number,
  sourceCols: number,
  targetCols: number,
  lambda: number,
): Float64Array | null {
  if (
    rows <= 0 ||
    sourceCols <= 0 ||
    targetCols <= 0 ||
    lambda < 0 ||
    source.length < rows * sourceCols ||
    target.length < rows * targetCols
  )
    return null;

  // Assemble symmetric normal matrix G = T^T T (targetCols x targetCols).
  const G: number[][] = Array.from({ length: targetCols }, (): number[] =>
    new Array<number>(targetCols).fill(0),
  );
  for (let r: number = 0; r < rows; ++r) {
    const tOff: number = r * targetCols;
    for (let i: number = 0; i < targetCols; ++i) {
      const ti: number = target[tOff + i]!;
      if (ti === 0) continue;
      const rowG: number[] = G[i]!;
      for (let j: number = i; j < targetCols; ++j)
        rowG[j] = rowG[j]! + ti * target[tOff + j]!;
    }
  }
  for (let i: number = 0; i < targetCols; ++i)
    for (let j: number = 0; j < i; ++j) G[i]![j] = G[j]![i]!;

  const solve = prepareDenseCholesky(G, lambda);
  if (solve === null) return null;

  const M: Float64Array = new Float64Array(targetCols * sourceCols);
  const rhs: number[] = new Array<number>(targetCols);
  for (let s: number = 0; s < sourceCols; ++s) {
    rhs.fill(0);
    for (let r: number = 0; r < rows; ++r) {
      const sr: number = source[r * sourceCols + s]!;
      if (sr === 0) continue;
      const tOff: number = r * targetCols;
      for (let i: number = 0; i < targetCols; ++i)
        rhs[i] = rhs[i]! + target[tOff + i]! * sr;
    }
    const col: number[] = solve(rhs);
    for (let i: number = 0; i < targetCols; ++i)
      M[i * sourceCols + s] = col[i]!;
  }
  return M;
}
