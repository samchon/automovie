/**
 * Evaluates the zeroth-order modified Bessel function of the first kind for a
 * Kaiser window.
 *
 * Sums the power series `誇 ((x / 2)^k / k!)짼` until a term falls below
 * `1e-21` of the sum. It suits the bounded finite arguments of Kaiser window
 * design, `棺 ??1 ??r짼)` with `棺 ??0`. Callers keep their own window, cutoff
 * and normalization.
 *
 * @param x Finite argument.
 * @returns `I?(x)`.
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
