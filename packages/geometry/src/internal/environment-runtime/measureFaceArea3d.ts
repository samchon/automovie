import type { IAutoMovieVector3 } from "@automovie/interface";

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
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  for (let i = 0; i < ring.length; ++i) {
    const a: IAutoMovieVector3 = ring[i]!;
    const b: IAutoMovieVector3 = ring[(i + 1) % ring.length]!;
    sx += (a.y * b.z - a.z * b.y) * 0.5;
    sy += (a.z * b.x - a.x * b.z) * 0.5;
    sz += (a.x * b.y - a.y * b.x) * 0.5;
  }
  return dot({ x: sx, y: sy, z: sz }, normal);
}
