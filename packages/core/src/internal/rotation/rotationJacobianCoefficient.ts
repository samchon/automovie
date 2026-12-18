/**
 * The second-order coefficient `(theta - sin theta) / theta^3` of the SO(3)
 * Jacobians at a rotation of `theta` radians: the series up to a half turn,
 * where the closed form cancels, and the closed form past it.
 *
 * See applyRotationVectorJacobian for the source equations.
 */
export function rotationJacobianCoefficient(theta: number): number {
  const square: number = theta * theta;
  if (theta > Math.PI) return (1 - Math.sin(theta) / theta) / square;
  let sum: number = 1 / 6;
  let term: number = sum;
  for (let order: number = 4;; order += 2) {
    term *= -square / (order * (order + 1));
    const next: number = sum + term;
    if (next === sum) return sum;
    sum = next;
  }
}
