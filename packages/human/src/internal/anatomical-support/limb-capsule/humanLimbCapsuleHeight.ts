import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBindingLimb,
} from "@automovie/interface";

/**
 * A point's height over a limb's capsule.
 *
 * The nearest point on the segment decides the axis distance, and the
 * radius there grows cubically from `near` to `far` (convention: a limb
 * keeps its girth over most of its length and swells or narrows at its end).
 *
 * @param p The point, metres.
 * @returns Distance to the capsule's surface, metres; negative inside it.
 */
export function humanLimbCapsuleHeight(
  p: AutoMovieVector3Tuple,
  limb: IAutoMovieHumanBindingLimb,
): number {
  // Componentwise, without a vector per call: this runs per skin sample
  // and per limb.
  const d0: number = limb.to[0] - limb.from[0];
  const d1: number = limb.to[1] - limb.from[1];
  const d2: number = limb.to[2] - limb.from[2];
  const e0: number = p[0] - limb.from[0];
  const e1: number = p[1] - limb.from[1];
  const e2: number = p[2] - limb.from[2];
  const squared: number = d0 * d0 + d1 * d1 + d2 * d2;

  // The share of the segment the point projects to, clamped onto it.
  const f: number =
    squared === 0
      ? 0
      : Math.max(0, Math.min(1, (e0 * d0 + e1 * d1 + e2 * d2) / squared));
  return (
    Math.hypot(e0 - f * d0, e1 - f * d1, e2 - f * d2) -
    (limb.near + (limb.far - limb.near) * f * f * f)
  );
}
