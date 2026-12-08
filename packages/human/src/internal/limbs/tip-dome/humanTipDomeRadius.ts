/**
 * Closed-form half-ellipsoid transverse radius `r(d) = R * sqrt(1 - (d / H)^2)`
 * at axial distance `distanceFromBaseMm` from the dome base toward the pole.
 *
 * Mathematical basis (`Derived`):
 * - Exact meridian profile of an ellipsoid of revolution with base radius
 *   `baseReachMm` (`R > 0`) and axial semi-axis `domeLengthMm` (`H > 0`),
 *   meeting the cylinder wall orthogonally at `d = 0` (`r(0) = R`, `r'(0) = 0`)
 *   and closing smoothly at the pole `d = H` (`r(H) = 0`).
 */
export function humanTipDomeRadius(
  distanceFromBaseMm: number,
  domeLengthMm: number,
  baseReachMm: number,
): number {
  if (domeLengthMm <= 0)
    throw new Error("tip dome radius requires positive domeLengthMm");
  if (baseReachMm <= 0)
    throw new Error("tip dome radius requires positive baseReachMm");
  if (distanceFromBaseMm < 0 || distanceFromBaseMm > domeLengthMm)
    throw new Error(
      "tip dome radius requires distanceFromBaseMm in [0, domeLengthMm]",
    );
  const ratio: number = distanceFromBaseMm / domeLengthMm;
  return baseReachMm * Math.sqrt(Math.max(0, 1 - ratio * ratio));
}
