import { inverseLeftJacobian as internalInverseLeftJacobian } from "../internal/rotation-vector/inverseLeftJacobian";
import { leftJacobian as internalLeftJacobian } from "../internal/rotation-vector/leftJacobian";
import { multiplyTurns as internalMultiplyTurns } from "../internal/rotation-vector/multiplyTurns";
import { turnOfVector as internalTurnOfVector } from "../internal/rotation-vector/turnOfVector";
import { turnVector as internalTurnVector } from "../internal/rotation-vector/turnVector";
import { vectorOfTurn as internalVectorOfTurn } from "../internal/rotation-vector/vectorOfTurn";

/**
 * Turns as rotation vectors in radians and as unit quaternions, over plain numbers.
 *
 * All of them give equal bits on every machine.
 */
export namespace AutoMovieGeometryRotationVectorOperations {
  /** Write the unit quaternion x, y, z, w of a rotation vector. */
  export const turnOfVector = internalTurnOfVector;

  /** Write the shortest rotation vector of a unit quaternion. */
  export const vectorOfTurn = internalVectorOfTurn;

  /** Write the matrix from the rate of a rotation vector to the turning speed. */
  export const leftJacobian = internalLeftJacobian;

  /** Write the matrix from the turning speed to the rate of a rotation vector. */
  export const inverseLeftJacobian = internalInverseLeftJacobian;

  /** Write the product of two quaternions x, y, z, w: the right turn first, then the left. */
  export const multiplyTurns = internalMultiplyTurns;

  /** Write a vector turned by a unit quaternion x, y, z, w. */
  export const turnVector = internalTurnVector;
}
