import type { IAutoMovieVector3 } from "@automovie/interface";

import { sumDoubledArea } from "../planar-area/sumDoubledArea";
import { dot } from "../vectors/vector3";

/**
 * Signed planar area of a 3D ring projected onto `normal`, in square metres.
 *
 * Positive when the ring runs counterclockwise as seen from the side `normal`
 * points toward.
 */
export function measureFaceArea3d(
  ring: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
): number {
  if (ring.length < 3) return 0;
  return dot({
    x: normal.x && sumDoubledArea(ring, "y", "z"),
    y: normal.y && sumDoubledArea(ring, "z", "x"),
    z: normal.z && sumDoubledArea(ring, "x", "y"),
  }, normal) / 2;
}
