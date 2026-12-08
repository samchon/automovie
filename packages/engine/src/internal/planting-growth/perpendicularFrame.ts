import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPerpendicularFrameResult } from "./IPerpendicularFrameResult";

/**
 * A deterministic orthonormal pair perpendicular to one unit axis.
 *
 * Duff et al., "Building an Orthonormal Basis, Revisited" (JCGT 2017). The sign
 * trick is what keeps `sign + axis.z` away from zero for every unit axis, so
 * the signed frame remains deterministic across all unit directions; its sign
 * branch is not globally continuous.
 */
export function perpendicularFrame(
  axis: IAutoMovieVector3,
): IPerpendicularFrameResult {
  const sign: number = axis.z >= 0 ? 1 : -1;
  const a: number = -1 / (sign + axis.z);
  const b: number = axis.x * axis.y * a;
  return {
    u: {
      x: 1 + sign * axis.x * axis.x * a,
      y: sign * b,
      z: -sign * axis.x,
    },
    v: { x: b, y: sign + axis.y * axis.y * a, z: -axis.y },
  };
}
