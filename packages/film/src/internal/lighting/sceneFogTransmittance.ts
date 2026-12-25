import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFog } from "@automovie/interface";

/**
 * Share of light that passes the fog up to a point.
 *
 * A medium follows Beer and Lambert along the ray. A fog that declares only its
 * density follows the squared exponential law over the depth along the camera's
 * axis.
 *
 * @reference [Beer-Lambert law](https://en.wikipedia.org/wiki/Beer%E2%80%93Lambert_law):
 *   exponential transmittance of an absorbing and scattering medium
 * @reference [three.js](https://github.com/mrdoob/three.js):
 *   `FogExp2` squared exponential fog transmittance `exp(-(density * depth)^2)`
 * @param depthMeters Depth of the point along the camera's axis.
 * @param lengthMeters Distance of the point from the camera. Omitted, the depth.
 */
export function sceneFogTransmittance(
  fog: IAutoMovieFog | null | undefined,
  depthMeters: number,
  lengthMeters: number = Math.abs(depthMeters),
): number {
  if (fog === null || fog === undefined) return 1;
  if (fog.medium)
    return AutoMovieGeometryMath.exp(
      -(fog.medium.absorption + fog.medium.scattering) * lengthMeters,
    );
  const opticalDepth: number = fog.density * depthMeters;
  return AutoMovieGeometryMath.exp(-(opticalDepth * opticalDepth));
}
