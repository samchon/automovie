import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

/**
 * Invert straight incisal separation on the increasing branch, in radians.
 *
 * Let r and s be the distances of the two points from the axis, h their
 * axial separation and phase the signed angle from upper to lower about the
 * positive axis. Opening rotates about the negative axis. The cosine rule
 * gives g² = h² + (r - s)² + 4rs sin²((flexion - phase) / 2).
 */
export function humanJawFlexion(
  metric: Pick<IAutoMovieHumanPreparedSkinJaw, "phase" | "minimumDistance" | "diameter">,
  separation: number,
): number {
  const { phase, minimumDistance, diameter } = metric;
  const sine: number = Math.sqrt(
    (separation - minimumDistance) * (separation + minimumDistance),
  ) / diameter;
  if (!(sine >= 0 && sine <= 1))
    throw new RangeError("Incisal separation is outside the jaw's circle.");
  const angle: number = phase + 2 * AutoMovieGeometryMath.asin(sine);
  if (!(angle > 0 && angle < Math.PI))
    throw new RangeError("Incisal separation requires an invalid opening angle.");
  return angle;
}
