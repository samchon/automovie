import type { IAutoMovieVector3 } from "@automovie/interface";

import { jacobianPolynomialTransform } from "./jacobianPolynomialTransform";
import { rotationAxesParallel } from "./rotationAxesParallel";
import { rotationJacobianCoefficient } from "./rotationJacobianCoefficient";

/**
 * The SO(3) right Jacobian and its inverse for body rotation vectors.
 *
 * Solà et al., A micro Lie theory, equations 68, 143 and 144:
 * https://arxiv.org/pdf/1812.01537. If R=R0 Exp(r), body angular velocity is
 * Jr(r) r'. The inverse is nonsingular before the first 2 pi pole. Stable
 * convergent series follow the sine/cosine Maclaurin series in
 * https://dlmf.nist.gov/4.19.E1 and https://dlmf.nist.gov/4.19.E2.
 *
 * Apply Jr(r) to a rotation-vector derivative; return null on overflow.
 */
export function applyRotationVectorJacobian(
  r: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const theta: number = Math.hypot(r.x, r.y, r.z);
  if (theta === 0 || rotationAxesParallel(r, derivative))
    return { x: derivative.x, y: derivative.y, z: derivative.z };
  const half: number = theta / 2;
  const sinc: number = half === 0 ? 1 : Math.sin(half) / half;
  return jacobianPolynomialTransform(
    r,
    derivative,
    -0.5 * sinc * sinc,
    rotationJacobianCoefficient(theta),
  );
}
