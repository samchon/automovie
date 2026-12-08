import type { IAutoMovieVector3 } from "@automovie/interface";

import { jacobianPolynomialTransform } from "./jacobianPolynomialTransform";
import { rotationAxesCommuting } from "./rotationAxesCommuting";
import { rotationAxesParallel } from "./rotationAxesParallel";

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
  const square: number = theta * theta;
  const half: number = theta / 2;
  let c: number = (1 - half / Math.tan(half)) / square;
  if (theta <= Math.PI) {
    let sum: number = 1 / 12;
    let term: number = sum;
    for (let k: number = 0; ; k++) {
      term *= (-square * (k + 2)) / ((k + 1) * (2 * k + 5) * (2 * k + 6));
      const next: number = sum + term;
      if (next === sum) break;
      sum = next;
    }
    const sinc: number = half === 0 ? 1 : Math.sin(half) / half;
    c = sum / (sinc * sinc);
  }
  return jacobianPolynomialTransform(r, rate, 0.5, c);
}
