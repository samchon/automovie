/**
 * The Bernstein coefficients of a polynomial on the stretch from 0 to 1.
 *
 * The polynomial never leaves their range there.
 *
 * @param terms Factors of its powers, from the constant one on.
 */
export function bernsteinCoefficients(
  terms: readonly number[],
): readonly number[] {
  const degree: number = terms.length - 1;
  return terms.map((_, at: number): number => {
    let share: number = 1;
    let sum: number = 0;
    for (let power: number = 0; power <= at; ++power) {
      sum += share * terms[power];
      share *= (at - power) / Math.max(1, degree - power);
    }
    return sum;
  });
}
