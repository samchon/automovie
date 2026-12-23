import type { IAutoMovieFog } from "@automovie/interface";

/**
 * Share of light that passes the fog up to a depth along the camera's axis.
 *
 * @todo `IAutoMovieFog` declares the density of this squared law, and the
 * renderer draws it. Once it declares absorption and scattering per metre, both
 * use `exp(-(absorption + scattering) * length)` along the ray.
 */
export function sceneFogTransmittance(
  fog: IAutoMovieFog | null | undefined,
  depthMeters: number,
): number {
  if (fog === null || fog === undefined) return 1;
  const opticalDepth: number = fog.density * depthMeters;
  return Math.exp(-(opticalDepth * opticalDepth));
}
