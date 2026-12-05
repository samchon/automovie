import { MOTION_TRAJECTORY_DEFECT_NODES } from "./MOTION_TRAJECTORY_DEFECT_NODES";
import { prepareMotionTrajectoryPolynomialSlope } from "./prepareMotionTrajectoryPolynomialSlope";

/**
 * Complete a C1 cubic with the cited two interior derivatives.
 */
export function fitMotionTrajectoryPolynomial(
  a: number,
  b: number,
  c: number,
  firstRate: number,
  secondRate: number,
): number[] {
  const cubic: (u: number) => number = prepareMotionTrajectoryPolynomialSlope(a, b, c, 0);
  const left: number = firstRate - cubic(MOTION_TRAJECTORY_DEFECT_NODES[0]);
  const right: number = secondRate - cubic(MOTION_TRAJECTORY_DEFECT_NODES[1]);
  return [
    a,
    b,
    c,
    (left * second[1] - right * first[1]) / determinant,
    (first[0] * right - second[0] * left) / determinant,
  ];
}

/**
 * Derivative weights of u²(1-u)² and u³(1-u)² at the first node.
 */
const first: readonly [number, number] = weights(MOTION_TRAJECTORY_DEFECT_NODES[0]);

/**
 * The same derivative weights at the second node.
 */
const second: readonly [number, number] = weights(MOTION_TRAJECTORY_DEFECT_NODES[1]);

/**
 * Nonzero determinant of the two distinct interior derivative constraints.
 */
const determinant: number = first[0] * second[1] - first[1] * second[0];

/**
 * The two endpoint-vanishing basis functions' derivative weights.
 */
function weights(u: number): readonly [number, number] {
  const u2: number = u * u;
  const u3: number = u2 * u;
  return [2 * u - 6 * u2 + 4 * u3, 3 * u2 - 8 * u3 + 5 * u3 * u];
}
