import { MOTION_TRAJECTORY_DEFECT_DETERMINANT } from "./MOTION_TRAJECTORY_DEFECT_DETERMINANT";
import { MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS } from "./MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS";
import { MOTION_TRAJECTORY_DEFECT_NODES } from "./MOTION_TRAJECTORY_DEFECT_NODES";
import { MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS } from "./MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS";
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
  const cubic: (u: number) => number = prepareMotionTrajectoryPolynomialSlope(
    a,
    b,
    c,
    0,
  );
  const left: number = firstRate - cubic(MOTION_TRAJECTORY_DEFECT_NODES[0]);
  const right: number = secondRate - cubic(MOTION_TRAJECTORY_DEFECT_NODES[1]);
  return [
    a,
    b,
    c,
    (left * MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS[1] - right * MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS[1]) / MOTION_TRAJECTORY_DEFECT_DETERMINANT,
    (MOTION_TRAJECTORY_DEFECT_FIRST_WEIGHTS[0] * right - MOTION_TRAJECTORY_DEFECT_SECOND_WEIGHTS[0] * left) / MOTION_TRAJECTORY_DEFECT_DETERMINANT,
  ];
}
