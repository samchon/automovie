import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";

/**
 * Convert a rotation vector's derivative into spatial angular velocity through
 * the left Jacobian of SO(3).
 */
export function rotationVectorVelocity(
  vector: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
): IAutoMovieVector3 {
  const angle: number = length(vector);
  const first: number =
    angle > 1e-5
      ? (1 - Math.cos(angle)) / (angle * angle)
      : 0.5 - (angle * angle) / 24;
  const second: number =
    angle > 1e-5
      ? (angle - Math.sin(angle)) / powBinary64(angle, 3)
      : 1 / 6 - (angle * angle) / 120;
  const turned: IAutoMovieVector3 = cross(vector, derivative);
  return add(
    derivative,
    add(scale(turned, first), scale(cross(vector, turned), second)),
  );
}
