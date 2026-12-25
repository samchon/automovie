import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Default softness margin as a fraction of chain reach. */
const DEFAULT_MARGIN_SHARE: number = 0.05;

/**
 * Smoothly clamp a target distance strictly below a kinematic chain's full-extension reach
 * using a C-infinity softmin, avoiding exact full-extension Jacobian singularities while
 * preserving interior target distances.
 *
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): smooth reach-ceiling clamping.
 */
export function softminReach(
  distance: number,
  maxReach: number,
  margin: number = DEFAULT_MARGIN_SHARE * maxReach,
): number {
  if (!(maxReach > 0) || !(distance > 0)) return 0;
  if (!Number.isFinite(maxReach)) return distance;
  if (!Number.isFinite(distance)) return maxReach;
  if (!Number.isFinite(margin) || !(margin > 0))
    return Math.min(distance, maxReach);
  const x: number = (maxReach - distance) / margin;
  if (!Number.isFinite(x)) return x > 0 ? distance : maxReach;
  const softplus: number =
    x >= 0
      ? x + AutoMovieGeometryMath.log(1 + AutoMovieGeometryMath.exp(-x))
      : AutoMovieGeometryMath.log(1 + AutoMovieGeometryMath.exp(x));
  const clamped: number = maxReach - margin * softplus;
  const ceiling: number = Math.min(distance, maxReach);
  return clamped <= 0 ? 0 : clamped >= ceiling ? ceiling : clamped;
}
