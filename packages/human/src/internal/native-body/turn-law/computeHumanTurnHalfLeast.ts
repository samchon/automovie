/**
 * Compute the minimum jointed-turn half-length `h` (mm) required for sections
 * perpendicular to a quintic-smoothstep turn to remain non-overlapping on the
 * concave side (`Derived` regular-offset condition).
 *
 * Mathematical basis (`Derived`, `docs/techniques/joint-logic.md`):
 * - Along a jointed turn of total bend angle `theta >= 0` over arclength `2 h`,
 *   the tangent turns by `theta * S(x)` where `S(x) = 10 x^3 - 15 x^4 + 6 x^5`
 *   has maximum derivative `S'(0.5) = 15 / 8`.
 * - Maximum path curvature is therefore `kappa_max = 15 theta / (16 h)`.
 * - An offset point at concave reach `r >= 0` moves at speed `1 - kappa r`,
 *   which stays strictly positive (regular, non-folding sweep) if and only if
 *   `h > (15 / 16) * theta * r`.
 */
export function computeHumanTurnHalfLeast(
  angleRad: number,
  concaveReachMm: number,
): number {
  if (angleRad < 0 || concaveReachMm < 0)
    throw new Error("turn rule needs a nonnegative angle and reach");
  return (15 / 16) * angleRad * concaveReachMm;
}
