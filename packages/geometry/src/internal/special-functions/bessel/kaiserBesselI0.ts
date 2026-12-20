/**
 * Evaluate the modified Bessel function I0 for Kaiser window design.
 *
 * Sums the power series of ((x / 2)^k / k!)^2 until a term falls below 1e-21 of
 * the sum, which suits the bounded arguments of a Kaiser window.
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
