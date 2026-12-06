import type { IAutoMovieVector3 } from "@automovie/interface";

import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/**
 * Convert a spatial angular velocity into a rotation vector's derivative
 * through the inverse left Jacobian of SO(3); the cot(θ/2) form stays finite
 * at π.
 */
export function rotationVectorDerivative(
  vector: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): IAutoMovieVector3 {
  const angle: number = length(vector);
  const factor: number =
    angle > 1e-5
      ? (1 - angle / (2 * Math.tan(angle / 2))) / (angle * angle)
      : 1 / 12 + (angle * angle) / 720;
  const turned: IAutoMovieVector3 = cross(vector, velocity);
  return add(
    subtract(velocity, scale(turned, 0.5)),
    scale(cross(vector, turned), factor),
  );
}
