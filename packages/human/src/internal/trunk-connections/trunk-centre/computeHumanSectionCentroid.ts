import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type { IAutoMovieViewChain } from "@automovie/interface";

/**
 * Compute the 2D area centroid `[u, v]` (mm) of an admitted star-shaped conic
 * section about its chart origin.
 *
 * Mathematical basis (`Derived`):
 * - In polar coordinates `(r(t), t)` about the chart origin, Green's theorem
 *   gives enclosed area `A = (1/2) integral_0^{2 pi} r(t)^2 dt` and first
 *   moments `M_u = (1/3) integral_0^{2 pi} r(t)^3 cos(t) dt`,
 *   `M_v = (1/3) integral_0^{2 pi} r(t)^3 sin(t) dt`.
 * - Evaluated by the uniform periodic trapezoidal rule over `quadraturePhases`
 *   samples, which converges spectrally on smooth periodic boundaries.
 *
 * @param section Admitted conic chain section.
 * @param quadraturePhases Uniform angular sample count (integer >= 16).
 * @returns `[uCentroidMm, vCentroidMm]`.
 */
export function computeHumanSectionCentroid(
  section: IAutoMovieViewChain.ISection,
  quadraturePhases: number,
): [number, number] {
  if (section.fault !== null)
    throw new Error("trunk centre: the section is not admitted: " + section.fault);
  if (!Number.isInteger(quadraturePhases) || quadraturePhases < 16)
    throw new Error("trunk centre quadraturePhases must be an integer >= 16");

  let area: number = 0;
  let u: number = 0;
  let v: number = 0;
  for (let j: number = 0; j < quadraturePhases; ++j) {
    const t: number = (2 * Math.PI * j) / quadraturePhases;
    const r: number = AutoMovieGeometryViewChain.radius(section, t);
    const r2: number = r * r;
    const r3: number = r2 * r;
    area += r2;
    u += r3 * Math.cos(t);
    v += r3 * Math.sin(t);
  }
  return [(2 * u) / (3 * area), (2 * v) / (3 * area)];
}
