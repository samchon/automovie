// Re-entrancy-guarded overwritten leaf scratch for sparse active-column accumulation.
let sharedBusy: boolean = false;
let sharedActive: Int32Array = new Int32Array(64);
let sharedValues: Float64Array = new Float64Array(64);

/**
 * The normal matrix of the selected Jacobian columns.
 *
 * Ceres 70d6efc7, DenseNormalCholeskySolver::SolveImpl, forms one triangle
 * by rank update. Keep the original residual order for every sum. Inactive
 * clearance rows and unrelated joint axes contribute exact zeros.
 */
export function gram(
  J: readonly (readonly number[])[],
  at: readonly number[],
): number[][] {
  const m: number = at.length;
  const out: number[][] = new Array<number[]>(m);
  for (let a: number = 0; a < m; ++a) out[a] = new Array<number>(m).fill(0);
  const ownShared: boolean = !sharedBusy;
  if (ownShared) {
    sharedBusy = true;
    if (sharedActive.length < m) {
      const cap: number = Math.max(m, sharedActive.length * 2);
      sharedActive = new Int32Array(cap);
      sharedValues = new Float64Array(cap);
    }
  }
  const active: Int32Array = ownShared ? sharedActive : new Int32Array(m);
  const values: Float64Array = ownShared ? sharedValues : new Float64Array(m);
  try {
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
  } finally {
    if (ownShared) sharedBusy = false;
  }
}
