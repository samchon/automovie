import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

/**
 * The ellipse's curvature at its lateral extreme: `rz / rx^2`, 1/mm.
 *
 * @param oval The ellipse.
 * @returns The curvature.
 */
export function humanArmRootOvalCurvature(oval: IAutoMovieHumanDeltoidCap.IOval): number {
  return oval.rz / (oval.rx * oval.rx);
}
