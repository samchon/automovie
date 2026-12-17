import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

/**
 * Derived curvature at maximum Z. There the tangent speed is the half
 * chord, and the normal component of the second derivative is minus rz.
 *
 * @param oval The ellipse.
 * @returns The curvature.
 */
export function humanArmRootOvalCurvature(
  oval: IAutoMovieHumanDeltoidCap.IOval,
): number {
  return oval.rz / oval.halfChord / oval.halfChord;
}
