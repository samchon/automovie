import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceLineBody } from "../surface-line/ISurfaceLineBody";
import { addScaled } from "../vectors/vector3/addScaled";
import { dot } from "../vectors/vector3/dot";

/**
 * Read how far a point has to go against its normal until nothing of a solid lies behind it.
 *
 * @param outward Unit normal of the surface.
 * @param greatest Depth that is not passed, metres.
 * @returns 0 where the solid does not reach below the surface there.
 */
export function depthAlong(
  body: ISurfaceLineBody,
  point: IAutoMovieVector3,
  outward: IAutoMovieVector3,
  greatest: number,
): number {
  const from: IAutoMovieVector3 = addScaled(point, outward, -greatest);
  const [first] = body.crossings(from, outward, 0);
  if (first === undefined) return 0;
  // A line that first goes out has begun inside of the solid.
  return dot(first.normal, outward) >= 0
    ? greatest
    : Math.max(0, greatest - first.distance);
}
