import type { IAutoMovieVector3 } from "@automovie/interface";

import { decomposeSingularMatrix } from "../../dense-linear-algebra/matrixReduction/decomposeSingularMatrix";
import { PHYSICAL_SINGULAR_BUDGET } from "../../physical-singular-budget/PHYSICAL_SINGULAR_BUDGET";
import { DEG2RAD } from "../../rotation/quaternion";
import type { IJacobianVariable } from "./IJacobianVariable";
import { MANIPULABILITY_ROTATION_WEIGHT } from "./MANIPULABILITY_ROTATION_WEIGHT";
import { preparePointJacobian } from "./preparePointJacobian";

/**
 * Measure how freely a chain moves and turns its tip from a posture.
 *
 * The product of the singular values of the tip's Jacobian, whose rotational
 * rows weigh `MANIPULABILITY_ROTATION_WEIGHT`, as Simox f25ad51490 computes in
 * `VirtualRobot/IK/PoseQualityManipulability.cpp`, `getSingularValues` and
 * `getManipulability` with `eMultiplySV`. With six joints or more it equals
 * `√det(J Jᵀ)`, the measure in asymmetric_manipulation `src/ext_rel_jac.cpp`,
 * `computeAlpha`.
 *
 * @param variables The chain's joints, from its root to its tip.
 * @param tip The world point the chain moves, in metres.
 * @returns Zero where the chain is singular. Only chains with equally many
 *   joints have comparable values.
 */
export function measureManipulability(
  variables: readonly IJacobianVariable[],
  tip: IAutoMovieVector3,
): number {
  const moved: IAutoMovieVector3[] = preparePointJacobian({})(variables, tip);
  const columns: number[][] = variables.map(
    ({ axis }: IJacobianVariable, joint: number): number[] => {
      const { x, y, z }: IAutoMovieVector3 = moved[joint]!;
      return [
        x / DEG2RAD,
        y / DEG2RAD,
        z / DEG2RAD,
        axis.x * MANIPULABILITY_ROTATION_WEIGHT,
        axis.y * MANIPULABILITY_ROTATION_WEIGHT,
        axis.z * MANIPULABILITY_ROTATION_WEIGHT,
      ];
    },
  );
  const rows: number[][] = [0, 1, 2, 3, 4, 5].map((row: number): number[] =>
    columns.map((column: readonly number[]): number => column[row]!),
  );
  // The thin decomposition has as many values as the smaller dimension.
  return decomposeSingularMatrix(rows, PHYSICAL_SINGULAR_BUDGET)
    .singularValues.slice(0, rows.length)
    .reduce((product: number, value: number): number => product * value, 1);
}
