import type { IAutoMovieVector3 } from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import { jacobianPolynomialTransform } from "./jacobianPolynomialTransform";
import { rotationJacobianCoefficient } from "./rotationJacobianCoefficient";

/**
 * Convert a rotation vector's derivative into spatial angular velocity through
 * the left Jacobian of SO(3).
 */
export function rotationVectorVelocity(
  vector: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
): IAutoMovieVector3 {
  const angle: number = length(vector);
  const half: number = angle / 2;
  const sinc: number = half === 0 ? 1 : Math.sin(half) / half;
  return jacobianPolynomialTransform(
    vector,
    derivative,
    0.5 * sinc * sinc,
    rotationJacobianCoefficient(angle),
  );
}
