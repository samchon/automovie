/**
 * Prepare the clamped cubic spline through `(x_i, y_i)` and two derivatives.
 *
 * Both end slopes are zero; the second derivatives come from a Thomas sweep.
 */
export function constructionSplitBandClamped(
  x: readonly number[],
  y: readonly number[],
): (t: number) => [number, number, number] {
  const m: number = x.length;
  const h: number[] = Array.from(
    { length: m - 1 },
    (_: unknown, i: number): number => x[i + 1]! - x[i]!,
  );
  const a: number[] = new Array<number>(m).fill(0);
  const b: number[] = new Array<number>(m).fill(0);
  const c: number[] = new Array<number>(m).fill(0);
  const r: number[] = new Array<number>(m).fill(0);
  b[0] = h[0]! / 3;
  c[0] = h[0]! / 6;
  r[0] = (y[1]! - y[0]!) / h[0]!;
  for (let i: number = 1; i < m - 1; ++i) {
    a[i] = h[i - 1]! / 6;
    b[i] = (h[i - 1]! + h[i]!) / 3;
    c[i] = h[i]! / 6;
    r[i] = (y[i + 1]! - y[i]!) / h[i]! - (y[i]! - y[i - 1]!) / h[i - 1]!;
  }
  a[m - 1] = h[m - 2]! / 6;
  b[m - 1] = h[m - 2]! / 3;
  r[m - 1] = -(y[m - 1]! - y[m - 2]!) / h[m - 2]!;
  for (let i: number = 1; i < m; ++i) {
    const f: number = a[i]! / b[i - 1]!;
    b[i] = b[i]! - f * c[i - 1]!;
    r[i] = r[i]! - f * r[i - 1]!;
  }
  const M: number[] = new Array<number>(m).fill(0);
  M[m - 1] = r[m - 1]! / b[m - 1]!;
  for (let i: number = m - 2; i >= 0; --i)
    M[i] = (r[i]! - c[i]! * M[i + 1]!) / b[i]!;
  return (t: number): [number, number, number] => {
    let i: number = 0;
    while (i < m - 2 && t > x[i + 1]!) ++i;
    const hi: number = h[i]!;
    const A: number = (x[i + 1]! - t) / hi;
    const B: number = (t - x[i]!) / hi;
    const value: number =
      A * y[i]! +
      B * y[i + 1]! +
      (((A * A * A - A) * M[i]! + (B * B * B - B) * M[i + 1]!) * hi * hi) / 6;
    const slope: number =
      (y[i + 1]! - y[i]!) / hi +
      ((-(3 * A * A - 1) * M[i]! + (3 * B * B - 1) * M[i + 1]!) * hi) / 6;
    return [value, slope, A * M[i]! + B * M[i + 1]!];
  };
}
