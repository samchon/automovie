/** Add two polynomials whose coefficients begin at the lowest order, the second one times a factor. */
export function addPolynomials(
  a: readonly number[],
  b: readonly number[],
  factor: number = 1,
): number[] {
  return Array.from(
    { length: Math.max(a.length, b.length) },
    (_, order) => (a[order] ?? 0) + factor * (b[order] ?? 0),
  );
}
