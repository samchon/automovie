/**
 * Evaluate the modified Bessel function of the first kind `I_0(x)` via its
 * ascending power series `sum_{k=0}^inf ((x / 2)^k / k!)^2`.
 *
 * Stops once a nonnegative term falls below `1e-21 * sum` (well below
 * `Number.EPSILON = 2^-52 ≈ 2.22e-16`, so omitted tail terms cannot alter the
 * rounded binary64 sum). Finite results hold for `|x| <= 700` (covering all
 * Kaiser window parameters); larger `|x|` overflows `sum` to `Infinity`.
 *
 * @reference [Abramowitz and Stegun (1964), Handbook of Mathematical Functions §9.6.10](https://dlmf.nist.gov/10.25.E2): power series for modified Bessel function I_0(x)
 */
export function kaiserBesselI0(x: number): number {
  let sum: number = 1;
  let term: number = 1;
  for (let k: number = 1; term > sum * 1e-21; ++k) {
    term *= (x / (2 * k)) * (x / (2 * k));
    sum += term;
  }
  return sum;
}
