import type { AutoMovieHumanMoundLaw } from "../../../generation/anatomy/AutoMovieHumanMoundLaw";

/** Sum of the mound's medial, lateral and inferior radii. */
export function humanMoundLawSum(radii: AutoMovieHumanMoundLaw.IRadii): number {
  return radii.medial + radii.lateral + radii.inferior;
}
