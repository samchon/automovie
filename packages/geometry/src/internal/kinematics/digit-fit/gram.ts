/**
 * The normal matrix of the selected Jacobian columns.
 *
 * Ceres 70d6efc7, DenseNormalCholeskySolver::SolveImpl, forms one triangle
 * by rank update. Keep the original residual order for every sum. Inactive
 * clearance rows and unrelated joint axes contribute exact zeros.
 *
 * Uses optional caller-owned scratch arrays (zero module-level mutable state).
 */
export function gram(
  J: readonly (readonly number[])[],
  at: readonly number[],
  scratchActive?: Int32Array,
  scratchValues?: Float64Array,
): number[][] {
  const m: number = at.length;
  const out: number[][] = new Array<number[]>(m);
  for (let a: number = 0; a < m; ++a) out[a] = new Array<number>(m).fill(0);
  const active: Int32Array =
    scratchActive !== undefined && scratchActive.length >= m
      ? scratchActive
      : new Int32Array(m);
  const values: Float64Array =
    scratchValues !== undefined && scratchValues.length >= m
      ? scratchValues
      : new Float64Array(m);
  const rowCount: number = J.length;
  for (let r: number = 0; r < rowCount; ++r) {
    const row: readonly number[] = J[r]!;
    let count: number = 0;
    for (let a: number = 0; a < m; ++a) {
      const value: number = row[at[a]!]!;
      if (value === 0) continue;
      const product: number[] = out[a]!;
      active[count] = a;
      values[count++] = value;
      for (let k: number = 0; k < count; ++k) {
        const b: number = active[k]!;
        product[b] = product[b]! + value * values[k]!;
      }
    }
  }
  for (let a: number = 0; a < m; ++a) {
    const rowA: number[] = out[a]!;
    for (let b: number = 0; b < a; ++b) out[b]![a] = rowA[b]!;
  }
  return out;
}
