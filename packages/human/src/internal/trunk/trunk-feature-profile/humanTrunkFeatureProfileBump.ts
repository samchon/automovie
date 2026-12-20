import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * The unit profile.
 *
 * @param rho Normalised radius, at least 0.
 * @returns Height share in [0, 1].
 */
export function humanTrunkFeatureProfileBump(rho: number): number {
  return rho >= 1 ? 0 : AutoMovieGeometryMath.pow(1 - rho * rho, 3);
}
