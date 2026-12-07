/*
 * The normal matrix of some columns of a Jacobian.
 */
export function gram(
  J: readonly (readonly number[])[],
  at: readonly number[],
): number[][] {
  const m: number = at.length;
  const rows: number = J.length;
  const out: number[][] = new Array<number[]>(m);
  for (let a: number = 0; a < m; ++a) {
    const ci: number = at[a]!;
    const outRow: number[] = new Array<number>(m);
    for (let b: number = 0; b < m; ++b) {
      const cj: number = at[b]!;
      let s: number = 0;
      for (let r: number = 0; r < rows; ++r) {
        const row: readonly number[] = J[r]!;
        s += row[ci]! * row[cj]!;
      }
      outRow[b] = s;
    }
    out[a] = outRow;
  }
  return out;
}
