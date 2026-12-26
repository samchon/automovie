import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Width of the soft border as a part of the chain's reach. */
const MARGIN: number = 0.05;

/**
 * Smoothly clamp a target distance strictly below a kinematic chain's full-extension reach
 * using a C-infinity softmin, avoiding exact full-extension Jacobian singularities while
 * preserving interior target distances.
 *
 * @param maxReach Greatest reach, or infinity for a chain with an open slide.
 * @reference [ajian-motion](https://github.com/Ajian-Motion/ajian-motion): smooth reach-ceiling clamping.
 */
export function softminReach(distance: number, maxReach: number): number {
  if (maxReach === Infinity) return distance;
  if (maxReach <= 0) return 0;
  const margin: number = MARGIN * maxReach;
  const x: number = (maxReach - distance) / margin;
  const softplus: number =
    x >= 0
      ? x + AutoMovieGeometryMath.log(1 + AutoMovieGeometryMath.exp(-x))
      : AutoMovieGeometryMath.log(1 + AutoMovieGeometryMath.exp(x));
  const clamped: number = maxReach - margin * softplus;
  return Math.max(0, Math.min(clamped, distance, maxReach));
}
