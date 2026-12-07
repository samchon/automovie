/**
 * The absorb's settling time in pendulum time constants: the root of τ - ln τ
 * = 5 past the peak at τ = 1, where the critically damped travel τ e^(1 - τ)
 * of the peak has fallen to e^-4. Newton's method on the convex g(τ) = τ - ln
 * τ - 5 from τ = 7, right of the root, decreases monotonically onto it; eight
 * steps reach the double's precision.
 */
export const SETTLED: number = ((): number => {
  let tau: number = 7;
  for (let i: number = 0; i < 8; i++)
    tau -= (tau - Math.log(tau) - 5) / (1 - 1 / tau);
  return tau;
})();
