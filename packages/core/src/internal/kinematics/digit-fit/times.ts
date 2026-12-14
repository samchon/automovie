/*
 * Some columns of a Jacobian times a residual.
 */
export function times(
  J: readonly (readonly number[])[],
  at: readonly number[],
  r: readonly number[],
): number[] {
  const m: number = at.length;
  const rows: number = J.length;
  const out: number[] = new Array<number>(m);
  for (let a: number = 0; a < m; ++a) {
    const ci: number = at[a]!;
    let s: number = 0;
    for (let k: number = 0; k < rows; ++k) s += J[k]![ci]! * r[k]!;
    out[a] = s;
  }
  return out;
}
