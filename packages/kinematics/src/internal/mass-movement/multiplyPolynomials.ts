/** Multiply two polynomials whose coefficients begin at the lowest order. */
export function multiplyPolynomials(
  a: readonly number[],
  b: readonly number[],
): number[] {
  const product: number[] = new Array<number>(a.length + b.length - 1).fill(0);
  for (const [i, left] of a.entries())
    for (const [j, right] of b.entries())
    product[i +
    j]! +=
    left * right;
  return product;
}
