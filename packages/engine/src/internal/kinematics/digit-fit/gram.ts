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
  const out: number[][] = Array.from(
    { length: m },
    (): number[] => new Array<number>(m).fill(0),
  );
  const active: number[] = new Array<number>(m);
  const values: number[] = new Array<number>(m);
  for (const row of J) {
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
  for (let a: number = 0; a < m; ++a)
    for (let b: number = 0; b < a; ++b) out[b]![a] = out[a]![b]!;
  return out;
}
