import type { IAutoMoviePartFrame } from "@automovie/interface";

import { SPACE_QUATERNIONS } from "./SPACE_QUATERNIONS";

/** Construct a rigid part frame in metres and right-handed unit quaternion. */
export function spaceFrame(
  x: number,
  y: number,
  z: number,
  xyzw: readonly [number, number, number, number] = SPACE_QUATERNIONS.IDENTITY,
): IAutoMoviePartFrame {
  return { xyz: [x, y, z], xyzw };
}
