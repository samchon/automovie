import type { IAutoMovieVector3 } from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import { jacobianPolynomialTransform } from "./jacobianPolynomialTransform";
import { rotationJacobianInverseCoefficient } from "./rotationJacobianInverseCoefficient";

/**
 * Convert a spatial angular velocity into a rotation vector's derivative
 * through the inverse left Jacobian of SO(3), finite at π.
 */
export function rotationVectorDerivative(
  vector: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): IAutoMovieVector3 {
  return jacobianPolynomialTransform(
    vector,
    velocity,
    -0.5,
    rotationJacobianInverseCoefficient(length(vector)),
  );
}
