import { AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { jacobianPolynomialTransform } from "./jacobianPolynomialTransform";
import { rotationAxesCommuting } from "./rotationAxesCommuting";
import { rotationAxesParallel } from "./rotationAxesParallel";

const rotationJacobianInverseCoefficient = AutoMovieGeometryRotationOperations.rotationJacobianInverseCoefficient;

/**
 * Apply Jr(r)^-1 to a body rate within the first nonsingular chart.
 * See applyRotationVectorJacobian for the source equations.
 */
export function inverseRotationVectorJacobian(
  r: IAutoMovieVector3,
  rate: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const theta: number = Math.hypot(r.x, r.y, r.z);
  if (theta === 0) return { x: rate.x, y: rate.y, z: rate.z };
  if (
    rotationAxesParallel(r, rate) &&
    (theta < 2 * Math.PI || rotationAxesCommuting(r, rate))
  )
    return { x: rate.x, y: rate.y, z: rate.z };
  if (theta >= 2 * Math.PI) return null;
  return jacobianPolynomialTransform(
    r,
    rate,
    0.5,
    rotationJacobianInverseCoefficient(theta),
  );
}
