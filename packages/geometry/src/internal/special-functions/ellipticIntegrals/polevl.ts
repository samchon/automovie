/**
 * Evaluate a polynomial by Horner's rule from its leading coefficient.
 *
 * Port of Cephes `polevl` (`scipy/special/cephes/polevl.h`).
 */
export function polevl(x: number, coefficients: readonly number[]): number {
  let answer: number = coefficients[0]!;
  for (let i: number = 1; i < coefficients.length; i++)
    answer = answer * x + coefficients[i]!;
  return answer;
}
