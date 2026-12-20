import type {
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IOnRay } from "./IOnRay";

/**
 * Prepare a basis's direction at a swing and azimuth.
 *
 * The swing weights are shared, and each component keeps its original
 * grouping.
 */
export function prepareDirectionOnRay(
  basis: IAutoMovieSwingTwistBasis.IBasis,
): IOnRay {
  return (
    swingRadians: number,
    azimuthCosine: number,
    azimuthSine: number,
  ): IAutoMovieVector3 => {
    const c: number = Math.cos(swingRadians);
    const sine: number = Math.sin(swingRadians);
    const f: number = sine * azimuthCosine;
    const a: number = sine * azimuthSine;
    return {
      x: basis.u.x * c + (basis.e1.x * f + basis.e2.x * a),
      y: basis.u.y * c + (basis.e1.y * f + basis.e2.y * a),
      z: basis.u.z * c + (basis.e1.z * f + basis.e2.z * a),
    };
  };
}
