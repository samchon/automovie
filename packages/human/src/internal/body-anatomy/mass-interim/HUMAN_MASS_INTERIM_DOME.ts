import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanTrunkBuild } from "@automovie/interface";

/**
 * The profile of today's trunk masses as the mass part's knots: today's
 * domes rise as the bump `h = A (1 - rho^2)^3` over their footprint
 * (`AutoMovieHumanTrunkFeatureProfile.bump`), so at the share `a` of the
 * amplitude the footprint's radius has shrunk to `rho = sqrt(1 - a^(1/3))`,
 * the same share on every edge. These named samples are the current source
 * constraints. MassPart's bounded C2 interpolation is not exact analytic
 * bump replay: the inverse radius has an infinite AP derivative at a=0,
 * whereas this finite regular-wall construction holds its internal section.
 */
export const HUMAN_MASS_INTERIM_DOME: IAutoMovieHumanTrunkBuild.IMassLaw["profile"] = [
  0.25, 0.5, 0.75, 0.95,
].map((a: number): IAutoMovieHumanTrunkBuild.IMassLaw["profile"][number] => {
  const rho: number = Math.sqrt(1 - AutoMovieGeometryMath.pow(a, 1 / 3));
  return { at: a, shares: [rho, rho, rho, rho] };
});
