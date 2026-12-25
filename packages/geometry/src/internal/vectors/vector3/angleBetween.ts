import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../../binary64/binary64Operations/atan2Binary64";
import { cross } from "./cross";
import { dot } from "./dot";
import { length } from "./length";

/**
 * Measure the unsigned angle between two directions, in radians.
 *
 * The angle is `atan2(|a × b|, a · b)`, which keeps full precision near 0 and
 * near π where `acos` of the normalized dot loses it (Kahan, "How Futile are
 * Mindless Assessments of Roundoff in Floating-Point Computation?", 2006,
 * section 12). Neither operand needs unit length. The result lies in `[0, π]`;
 * a zero operand gives `atan2(0, 0)`, which is `0`.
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
  return atan2Binary64(length(cross(a, b)), dot(a, b));
}
