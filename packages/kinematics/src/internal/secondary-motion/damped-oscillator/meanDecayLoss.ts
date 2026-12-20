/** `1 - (1 - exp(-x)) / x`, with its series near zero. */
export function meanDecayLoss(x: number): number {
  if (Math.abs(x) > 0.125) return 1 + Math.expm1(-x) / x;
  let term: number = 0.5;
  let sum: number = term;
  for (let n: number = 3; n <= 12; ++n) {
    term *= -x / n;
    sum += term;
  }
  return x * sum;
}
