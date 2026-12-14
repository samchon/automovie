/** Differentiate scalar coefficients; a constant returns the zero constant. */
export function differentiateBernsteinScalar(
  c: readonly number[],
  scale: number = 1,
): number[] {
  return c.length === 1
    ? [0]
    : c
        .slice(1)
        .map(
          (p: number, i: number): number =>
            (p - c[i]!) * (c.length - 1) * scale,
        );
}
