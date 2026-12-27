/**
 * Turns as rotation vectors in radians and as unit quaternions, over plain numbers.
 *
 * All of them give equal bits on every machine.
 *
 * @module
 */
export { inverseLeftJacobian } from "../internal/rotation-vector/inverseLeftJacobian";
export { leftJacobian } from "../internal/rotation-vector/leftJacobian";
export { leftJacobianOfTurn } from "../internal/rotation-vector/leftJacobianOfTurn";
export { multiplyTurns } from "../internal/rotation-vector/multiplyTurns";
export { turnOfVector } from "../internal/rotation-vector/turnOfVector";
export { turnVector } from "../internal/rotation-vector/turnVector";
export { vectorOfTurn } from "../internal/rotation-vector/vectorOfTurn";
