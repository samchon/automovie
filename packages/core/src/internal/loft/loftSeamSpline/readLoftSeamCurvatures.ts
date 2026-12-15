/** Solve natural cubic spline second derivatives for each value column. */
export function readLoftSeamCurvatures(
  t: readonly number[],
  values: readonly (readonly number[])[],
): number[][] {
  const n: number = t.length;
  const width: number = values[0]!.length;
  const out: number[][] = new Array<number[]>(n);
  for (let i: number = 0; i < n; ++i)
    out[i] = new Array<number>(width).fill(0);
  if (n < 3) return out;
  const h: Float64Array = new Float64Array(n - 1);
  for (let i: number = 0; i < n - 1; ++i) h[i] = t[i + 1]! - t[i]!;
  const m: number = n - 2;
  // Factor the shared tridiagonal matrix once across all columns (0-ULP identical to per-column Thomas).
  const c: Float64Array = new Float64Array(m);
  const denom: Float64Array = new Float64Array(m);
  for (let r: number = 0; r < m; ++r) {
    const hPrev: number = h[r]!;
    const hNext: number = h[r + 1]!;
    const diagonal: number = 2 * (hPrev + hNext);
    const pivot: number = r === 0 ? diagonal : diagonal - hPrev * c[r - 1]!;
    denom[r] = pivot;
    c[r] = hNext / pivot;
  }
  const d: Float64Array = new Float64Array(m);
  for (let col: number = 0; col < width; ++col) {
    for (let r: number = 0; r < m; ++r) {
      const i: number = r + 1;
      const hPrev: number = h[r]!;
      const hNext: number = h[i]!;
      const rhs: number =
        6 *
        ((values[i + 1]![col]! - values[i]![col]!) / hNext -
          (values[i]![col]! - values[i - 1]![col]!) / hPrev);
      d[r] = (r === 0 ? rhs : rhs - hPrev * d[r - 1]!) / denom[r]!;
    }
    let nextM: number = d[m - 1]!;
    out[m]![col] = nextM;
    for (let r: number = m - 2; r >= 0; --r) {
      nextM = d[r]! - c[r]! * nextM;
      out[r + 1]![col] = nextM;
    }
  }
  return out;
}
