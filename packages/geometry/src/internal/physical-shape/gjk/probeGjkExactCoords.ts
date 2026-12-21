import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGjkSupportProbe } from "./IGjkSupportProbe";
import { probeGjkExactScalar } from "./probeGjkExactScalar";

/**
 * Probe the exact support vertex along a direction and its upper projection
 * over a packed flat `Float64Array` of `[x0, y0, z0, x1, y1, z1, ...]`
 * coordinates.
 *
 * Delegates to single-pass `probeGjkExactScalar` (which skips Pass 2 whenever
 * the Rump (2012) runner-up bound lies strictly below the winner's certified
 * upper projection).
 */
export function probeGjkExactCoords(
  coords: Float64Array,
  direction: IAutoMovieVector3,
): IGjkSupportProbe {
  const probeOut: Float64Array = new Float64Array(4);
  probeGjkExactScalar(coords, direction.x, direction.y, direction.z, probeOut);
  const bvx: number = probeOut[0]!;
  const bvy: number = probeOut[1]!;
  const bvz: number = probeOut[2]!;
  return {
    point: [
      [bvx, bvx],
      [bvy, bvy],
      [bvz, bvz],
    ],
    maximum: probeOut[3]!,
  };
}
