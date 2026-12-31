import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfaceLineBody } from "../surface-line/ISurfaceLineBody";
import { addScaled } from "../vectors/vector3/addScaled";
import { clearAlong } from "./clearAlong";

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
  return Math.max(
    0,
    greatest - clearAlong(body, addScaled(point, outward, -greatest), outward),
  );
}
