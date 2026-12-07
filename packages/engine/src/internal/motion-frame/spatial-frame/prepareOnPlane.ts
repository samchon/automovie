import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSweepRotation } from "../../../geometry/AutoMovieEngineSweepRotation";

/*
 * Frame helpers the entity-agnostic spatial kernels share: placing a local
 * point, reading a frame's heading and building the rotations a heading and a
 * ground normal give. The canonical frame has `+Y` up and `+Z` forward; a
 * heading is the angle about `+Y` from `+Z` toward `+X`.
 */

/**
 * The rotation whose up is an upward unit normal and whose forward lies in
 * the normal's plane with exactly the given plan heading, radians.
 *
 * Forward is `(sin h, f_y, cos h)` normalised, with `f_y` chosen so it is
 * perpendicular to the normal; its plan projection therefore keeps the
 * heading exactly, which the least rotation from `+Y` would not. The left
 * axis completes the right-handed basis, `X = Y × Z`.
 */
export function prepareOnPlane(
  heading: number,
): (normal: IAutoMovieVector3) => IAutoMovieQuaternion {
  const sx: number = Math.sin(heading);
  const cz: number = Math.cos(heading);
  return (normal: IAutoMovieVector3): IAutoMovieQuaternion => {
    const fy: number = -(normal.x * sx + normal.z * cz) / normal.y;
    const norm: number = Math.hypot(sx, fy, cz);
    const zx: number = sx / norm;
    const zy: number = fy / norm;
    const zz: number = cz / norm;
    const basis: number[] = [
      normal.y * zz - normal.z * zy,
      normal.z * zx - normal.x * zz,
      normal.x * zy - normal.y * zx,
      normal.x,
      normal.y,
      normal.z,
      zx,
      zy,
      zz,
    ];
    const out: number[] = [0, 0, 0, 1];
    AutoMovieEngineSweepRotation.fromBasis(basis, 0, 3, 6, out, 0);
    return { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! };
  };
}
