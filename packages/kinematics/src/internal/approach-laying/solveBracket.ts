/**
 * Find the root of a monotone continuous function on `[low, high]` using safeguarded
 * Illinois secant steps falling back to bisection.
 *
 * Converges to `tolerance` in ~3-5 evaluations on smooth curves while guaranteeing
 * worst-case bisection convergence.
 *
 * @param f Continuous function with `f(low)` and `f(high)` of opposite sign (or 0).
 * @param low Lower bracket bound.
 * @param high Upper bracket bound.
 * @param tolerance Stop once `high - low <= tolerance`.
 * @param side Return `"lower"` (`low`) or `"upper"` (`high`) endpoint when stopping.
 *
 * @reference [M. Dowell and P. Jarratt, A Modified Regula Falsi Method for Computing the Root of an Equation, BIT 11(2):168–174 (1971)](https://doi.org/10.1007/BF01934364): Illinois modified regula falsi root finding.
 */
export function solveBracket(
  f: (x: number) => number,
  low: number,
  high: number,
  tolerance: number,
  side: "lower" | "upper" = "upper",
): number {
  let a: number = low;
  let b: number = high;
  let fa: number = f(a);
  let fb: number = f(b);
  if (fa === 0) return a;
  if (fb === 0) return b;
  // Binary64 ULP floor (64 * Number.EPSILON, dimensionless relative to bracket endpoints) so the bracket cannot stall below floating-point precision.
  const tol: number = Math.max(
    tolerance,
    64 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b)),
  );
  let lastSide: number = 0;
  // 64 iterations exceed the 53-bit binary64 significand, guaranteeing convergence even under worst-case bisection.
  for (let step: number = 0; step < 64 && b - a > tol; ++step) {
    let x: number;
    const denom: number = fb - fa;
    if (denom !== 0 && Math.abs(denom) < Infinity) {
      const secant: number = b - (fb * (b - a)) / denom;
      // 5% dimensionless interior safeguard margin of the current bracket width, falling back to bisection when the secant step hugs an endpoint.
      const margin: number = 0.05 * (b - a);
      x = secant > a + margin && secant < b - margin ? secant : 0.5 * (a + b);
    } else {
      x = 0.5 * (a + b);
    }
    if (!(x > a && x < b)) break;
    const fx: number = f(x);
    if (fx === 0) return x;
    if ((fa > 0) === (fx > 0)) {
      a = x;
      fa = fx;
      if (lastSide === -1) fb *= 0.5;
      lastSide = -1;
    } else {
      b = x;
      fb = fx;
      if (lastSide === 1) fa *= 0.5;
      lastSide = 1;
    }
  }
  return side === "lower" ? a : b;
}
