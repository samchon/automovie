/**
 * Evaluate a polynomial by Horner's rule from its leading coefficient.
 *
 * Port of Cephes `polevl` (`scipy/special/cephes/polevl.h`).
 *
 * @reference [SciPy](https://github.com/scipy/scipy): the polynomial of its Cephes
 * sources
 */
export function polevl(x: number, coefficients: readonly number[]): number {
  let answer: number = coefficients[0]!;
  for (let i: number = 1; i < coefficients.length; i++)
    answer = answer * x + coefficients[i]!;
  return answer;
}
