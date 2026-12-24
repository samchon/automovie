/**
 * Give the control values of a polynomial over `[0, length]`.
 *
 * With `s = u / length` and the degree `n`, control value `i` is the sum over `k <= i`
 * of `C(i, k) / C(n, k)` times coefficient `k` of `s`. The polynomial never leaves
 * their hull, so a convex condition that holds at all of them holds everywhere.
 *
 * @param degree At least that of the polynomial. Several polynomials that are read
 *   together need the same one.
 */
export function controlPolynomial(
  coefficients: readonly number[],
  length: number,
  degree: number,
): number[] {
  const values: number[] = [];
  for (let i: number = 0; i <= degree; ++i) {
    let ratio: number = 1;
    let power: number = 1;
    let value: number = 0;
    for (let k: number = 0; k <= i && k < coefficients.length; ++k) {
      value += ratio * coefficients[k]! * power;
      ratio *= (i - k) / Math.max(1, degree - k);
      power *= length;
    }
    values.push(value);
  }
  return values;
}
