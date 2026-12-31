/**
 * Raise scalar degree without changing its polynomial; a requested reduction
 * rejects.
 */
export function elevateBernsteinScalar(
  c: readonly number[],
  degree: number,
): number[] {
  if (degree < c.length - 1)
    throw new Error("Degree reduction is not an elevation");
  const out: number[] = new Array<number>(degree + 1);
  for (let i: number = 0; i < c.length; ++i) out[i] = c[i]!;
  for (let n: number = c.length; n <= degree; ++n) {
    out[n] = out[n - 1]!;
    for (let i: number = n - 1; i >= 1; --i) {
      const alpha: number = i / n;
      out[i] = alpha * out[i - 1]! + (1 - alpha) * out[i]!;
    }
  }
  return out;
}
