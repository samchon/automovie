/**
 * Evaluate the modified Bessel function of the first kind `I_0(x)` via its
 * ascending power series `sum_{k=0}^inf ((x / 2)^k / k!)^2`.
 *
 * Through |x| = 700 the terms increase until k reaches |x| / 2, so the
 * stopping test can only succeed on the decreasing side. Every following
 * ratio is at most r = (350 / 351)^2. In exact arithmetic the omitted sum
 * is at most term * r / (1 - r), below 1.75e-19 times the partial sum.
 * Rounding of the terms and their sum is separate. Larger inputs may overflow.
 *
 * @reference [Abramowitz and Stegun (1964), Handbook of Mathematical Functions §9.6.10](https://dlmf.nist.gov/10.25.E2): power series for modified Bessel function I_0(x)
 */
export function kaiserBesselI0(x: number): number {
  let sum: number = 1;
  let term: number = 1;
  for (let k: number = 1; term > sum * 1e-21; ++k) {
    const ratio: number = x / (2 * k);
    term *= ratio * ratio;
    sum += term;
  }
  return sum;
}
