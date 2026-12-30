import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";

const LEAST: number = powerOfTwo(-250);
const MOST: number = powerOfTwo(250);

/**
 * Measure the unsigned angle between two directions, in radians.
 *
 * The angle is `atan2(|a × b|, a · b)`, which keeps full precision near 0 and
 * near π where `acos` of the normalized dot loses it (Kahan, "How Futile are
 * Mindless Assessments of Roundoff in Floating-Point Computation?", 2006,
 * section 12). Neither operand needs unit length. The result lies in `[0, π]`;
 * a zero operand gives `0`.
 *
 * Port of Godot `Vector3::angle_to` (MIT, `core/math/vector3.h`, 8bcb7986fa).
 *
 * @reference [Godot](https://github.com/godotengine/godot): the angle from the cross
 * and the dot product
 */
export function angleBetween(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const maxA: number = Math.max(Math.abs(a.x), Math.abs(a.y), Math.abs(a.z));
  const maxB: number = Math.max(Math.abs(b.x), Math.abs(b.y), Math.abs(b.z));
  if (maxA === 0 || maxB === 0) return 0;
  const scaleA: boolean = !(maxA > LEAST && maxA < MOST);
  const scaleB: boolean = !(maxB > LEAST && maxB < MOST);
  const ux: number = scaleA ? a.x / maxA : a.x;
  const uy: number = scaleA ? a.y / maxA : a.y;
  const uz: number = scaleA ? a.z / maxA : a.z;
  const vx: number = scaleB ? b.x / maxB : b.x;
  const vy: number = scaleB ? b.y / maxB : b.y;
  const vz: number = scaleB ? b.z / maxB : b.z;
  const cx: number = uy * vz - uz * vy;
  const cy: number = uz * vx - ux * vz;
  const cz: number = ux * vy - uy * vx;
  return atan2Binary64(hypotBinary64(cx, cy, cz), ux * vx + uy * vy + uz * vz);
}
