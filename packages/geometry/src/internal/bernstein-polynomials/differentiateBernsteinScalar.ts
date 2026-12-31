/** Differentiate scalar coefficients; a constant returns the zero constant. */
export function differentiateBernsteinScalar(
  c: readonly number[],
  scale: number = 1,
): number[] {
  const degree: number = c.length - 1;
  if (degree === 0) return [0];
  const out: number[] = new Array<number>(degree);
  let previous: number = c[0]!;
  for (let i: number = 0; i < degree; ++i) {
    const current: number = c[i + 1]!;
    out[i] = (current - previous) * degree * scale;
    previous = current;
  }
  return out;
}
