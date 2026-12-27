import { roundingBound } from "../scalar-arithmetic/roundingBound";

/**
 * Bound the rounding in the distance of a crossing of two support lines from a
 * third line, metres.
 *
 * With offsets up to `scale` and unit normals, a crossing lies within
 * `2 * scale / |determinant|`, and the determinant's own rounding is divided by
 * it once more. In units of `scale / determinant ** 2` the chain rounds 9 times
 * in Cramer's numerators, 14 in the determinant, 43 while two coordinates pass
 * de Casteljau's algorithm, 15 in the third offset and 15 in the distance; the
 * phase of an event adds 45 for the zero of its cubic, 18 for that cubic's
 * coefficients and 18 for the spacing of phases.
 */
export function supportSlackRounding(
  scale: number,
  determinant: number,
): number {
  return roundingBound(177, scale) / (determinant * determinant);
}
