/**
 * Exact-endpoint degree-5 polynomial approximation of `sin((pi/2) * u)` on
 * `u in [0, 1]` (`f(0) = 0`, `f(1) = 1`, max error `5.44e-4`, yielding
 * `<= 0.035%` turbulent eddy vertex displacement relative to flame height).
 */
export function evaluateFlameQuarterWave(u: number): number {
  const u2: number = u * u;
  return u * (QUARTER_WAVE_C1 + u2 * (QUARTER_WAVE_C3 + u2 * QUARTER_WAVE_C5));
}

const QUARTER_WAVE_C1: number = Math.PI / 2;
const QUARTER_WAVE_C3: number =
  -(QUARTER_WAVE_C1 * QUARTER_WAVE_C1 * QUARTER_WAVE_C1) / 6;
const QUARTER_WAVE_C5: number = 1 - QUARTER_WAVE_C1 - QUARTER_WAVE_C3;
