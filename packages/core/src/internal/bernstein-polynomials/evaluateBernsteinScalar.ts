/**
 * Evaluate scalar Bernstein coefficients by de Casteljau's algorithm,
 * preserving supplied coefficients at t=0 and t=1.
 */
export function evaluateBernsteinScalar(
  c: readonly number[],
  t: number,
): number {
  if (t === 0) return c[0]!;
  if (t === 1) return c.at(-1)!;
  if (c.length === 1) return c[0]!;
  if (c.length === 2) {
    const first: number = c[0]!,
      second: number = c[1]!;
    return first + t * (second - first);
  }
  if (c.length === 3 || c.length === 4) {
    let first: number = c[0]!,
      second: number = c[1]!,
      third: number = c[2]!;
    if (c.length === 4) {
      const fourth: number = c[3]!;
      first = first + t * (second - first);
      second = second + t * (third - second);
      third = third + t * (fourth - third);
    }
    first = first + t * (second - first);
    second = second + t * (third - second);
    return first + t * (second - first);
  }
  const row: number[] = [...c];
  for (let length: number = row.length; length > 1; length--)
    for (let i: number = 0; i + 1 < length; i++)
      row[i] = row[i]! + t * (row[i + 1]! - row[i]!);
  return row[0]!;
}
