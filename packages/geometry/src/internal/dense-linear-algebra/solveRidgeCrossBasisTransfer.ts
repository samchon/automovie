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
 * bases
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

  // Fuse G = T^T T (targetCols x targetCols) and B = T^T S (targetCols x sourceCols)
  // in one row-major pass so each entry of target and source is read once.
  const G: number[][] = new Array<number[]>(targetCols);
  for (let i: number = 0; i < targetCols; ++i)
    G[i] = new Array<number>(targetCols).fill(0);
  const B: Float64Array = new Float64Array(targetCols * sourceCols);
  const tRow: Float64Array = new Float64Array(targetCols);
  for (let r: number = 0; r < rows; ++r) {
    const tOff: number = r * targetCols;
    const sOff: number = r * sourceCols;
    for (let i: number = 0; i < targetCols; ++i)
      tRow[i] = target[tOff + i]!;
    for (let i: number = 0; i < targetCols; ++i) {
      const ti: number = tRow[i]!;
      if (ti === 0) continue;
      const rowG: number[] = G[i]!;
      for (let j: number = i; j < targetCols; ++j)
        rowG[j] = rowG[j]! + ti * tRow[j]!;
      const bOff: number = i * sourceCols;
      for (let s: number = 0; s < sourceCols; ++s)
        B[bOff + s] = B[bOff + s]! + ti * source[sOff + s]!;
    }
  }
  for (let i: number = 0; i < targetCols; ++i) {
    const rowG: number[] = G[i]!;
    for (let j: number = 0; j < i; ++j) rowG[j] = G[j]![i]!;
  }

  const scratch: Float64Array = new Float64Array(targetCols * targetCols);
  const solve = prepareDenseCholesky(G, lambda, scratch);
  if (solve === null) return null;

  const M: Float64Array = new Float64Array(targetCols * sourceCols);
  const rhs: number[] = new Array<number>(targetCols);
  for (let s: number = 0; s < sourceCols; ++s) {
    for (let i: number = 0; i < targetCols; ++i)
      rhs[i] = B[i * sourceCols + s]!;
    const col: number[] = solve(rhs);
    for (let i: number = 0; i < targetCols; ++i)
      M[i * sourceCols + s] = col[i]!;
  }
  return M;
}
