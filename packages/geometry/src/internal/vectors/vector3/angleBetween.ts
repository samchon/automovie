import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../../binary64/binary64Operations/atan2Binary64";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { cross } from "./cross";
import { dot } from "./dot";
import { length } from "./length";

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
  const u: IAutoMovieVector3 =
    maxA > LEAST && maxA < MOST
      ? a
      : { x: a.x / maxA, y: a.y / maxA, z: a.z / maxA };
  const v: IAutoMovieVector3 =
    maxB > LEAST && maxB < MOST
      ? b
      : { x: b.x / maxB, y: b.y / maxB, z: b.z / maxB };
  return atan2Binary64(length(cross(u, v)), dot(u, v));
}
