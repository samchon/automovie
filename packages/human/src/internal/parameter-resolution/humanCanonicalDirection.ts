import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Rotate clinical basis vectors into the canonical facing frame.
 *
 * Clinical anterior, superior and anatomical right become canonical +Z, +Y
 * and −X. This proper rotation preserves handedness and the sign of axial
 * rotations. A segment basis is transported one column at a time.
 */
export function humanCanonicalDirection(
  vector: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  // Adding positive zero canonicalizes either signed zero without affecting
  // any nonzero component of an admitted direction.
  return [-vector[2] + 0, vector[1] + 0, vector[0] + 0];
}
