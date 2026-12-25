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
  const tol: number = Math.max(tolerance, 64 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b)));
  let lastSide: number = 0;
  for (let step: number = 0; step < 64 && b - a > tol; ++step) {
    let x: number;
    const denom: number = fb - fa;
    if (denom !== 0 && Number.isFinite(denom)) {
      const secant: number = b - (fb * (b - a)) / denom;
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
