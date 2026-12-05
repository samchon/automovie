/** Solve natural cubic spline second derivatives for each value column. */
export function readLoftSeamCurvatures(
  t: readonly number[],
  values: readonly (readonly number[])[],
): number[][] {
  const n: number = t.length;
  const width: number = values[0]!.length;
  const out: number[][] = t.map((): number[] =>
    new Array<number>(width).fill(0),
  );
  if (n < 3) return out;
  const h: number[] = t
    .slice(1)
    .map((v: number, i: number): number => v - t[i]!);
  const m: number = n - 2;
  const c: number[] = new Array<number>(m);
  const d: number[] = new Array<number>(m);
  for (let col: number = 0; col < width; col++) {
    // Row i (interior): h_{i-1} M_{i-1} + 2 (h_{i-1} + h_i) M_i + h_i M_{i+1}
    // = 6 (secant_i - secant_{i-1}).
    for (let r: number = 0; r < m; r++) {
      const i: number = r + 1;
      const rhs: number =
        6 *
        ((values[i + 1]![col]! - values[i]![col]!) / h[i]! -
          (values[i]![col]! - values[i - 1]![col]!) / h[i - 1]!);
      const diagonal: number = 2 * (h[i - 1]! + h[i]!);
      const lower: number = h[i - 1]!;
      const upper: number = h[i]!;
      const denom: number = r === 0 ? diagonal : diagonal - lower * c[r - 1]!;
      c[r] = upper / denom;
      d[r] = (r === 0 ? rhs : rhs - lower * d[r - 1]!) / denom;
    }
    out[m]![col] = d[m - 1]!;
    for (let r: number = m - 2; r >= 0; r--)
      out[r + 1]![col] = d[r]! - c[r]! * out[r + 2]![col]!;
  }
  return out;
}
