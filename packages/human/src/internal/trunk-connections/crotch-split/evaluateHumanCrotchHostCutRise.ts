/**
 * Evaluate the C2 upper-thigh host-cut station rise `h(theta) = H * sin^4(theta - theta0)`
 * and its first two phase derivatives.
 *
 * Mathematical basis (`Derived`):
 * - `h(theta) = H s^4`
 * - `h'(theta) = 4 H s^3 c`
 * - `h''(theta) = 4 H s^2 (3 c^2 - s^2)`
 * where `s = sin(theta - theta0)` and `c = cos(theta - theta0)`.
 * - At both forks `theta = theta0` and `theta = theta0 + pi`, `s = 0` so
 *   value, first derivative, and second derivative (and third derivative)
 *   vanish identically, keeping fork endpoints and their 2-jets anchored to
 *   the trunk's original end ring while peaking at `H` on the lateral midline
 *   `theta = theta0 ± pi/2`.
 *
 * @param phaseRad Trunk section chart phase, radians.
 * @param riseMm Non-negative peak station rise, mm.
 * @param originPhaseRad Anterior fork phase origin, radians.
 * @returns `[riseMm, dRiseDPhase, d2RiseDPhase2]`.
 */
export function evaluateHumanCrotchHostCutRise(
  phaseRad: number,
  riseMm: number,
  originPhaseRad: number = 0,
): [number, number, number] {
  if (riseMm < 0)
    throw new Error("crotch host-cut peak rise must be non-negative");
  const delta: number = phaseRad - originPhaseRad;
  const s: number = Math.sin(delta);
  const c: number = Math.cos(delta);
  const s2: number = s * s;
  return [
    riseMm * s2 * s2,
    4 * riseMm * s2 * s * c,
    4 * riseMm * s2 * (3 * c * c - s2),
  ];
}
