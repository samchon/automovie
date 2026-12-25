import { sinBinary64, tanBinary64 } from "../binary64/binary64Operations";

/**
 * The second-order coefficient `(1 - (theta / 2) cot(theta / 2)) / theta^2` of
 * the inverse SO(3) Jacobians at a rotation of `theta` radians: the series up
 * to a half turn, where the closed form cancels, and the closed form past it.
 *
 * A value that is no number goes through the closed form, because the series would never end.
 *
 * See applyRotationVectorJacobian for the source equations.
 */
export function rotationJacobianInverseCoefficient(theta: number): number {
  const square: number = theta * theta;
  const half: number = theta / 2;
  if (!(theta <= Math.PI)) return (1 - half / tanBinary64(half)) / square;
  let sum: number = 1 / 12;
  let term: number = sum;
  for (let k: number = 0;; k++) {
    term *= (-square * (k + 2)) / ((k + 1) * (2 * k + 5) * (2 * k + 6));
    const next: number = sum + term;
    if (next === sum) break;
    sum = next;
  }
  const sinc: number = half === 0 ? 1 : sinBinary64(half) / half;
  return sum / (sinc * sinc);
}
