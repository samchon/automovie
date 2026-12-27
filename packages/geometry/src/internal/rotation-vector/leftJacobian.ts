import { leftJacobianOfTurn } from "./leftJacobianOfTurn";
import { turnOfVector } from "./turnOfVector";

/**
 * Write the matrix that turns the rate of a rotation vector into the turning speed, in
 * the axes in which the vector is stated.
 *
 * Where the turn of the vector is at hand, `leftJacobianOfTurn` answers without a sine.
 *
 * @param out Receives nine numbers from `at` on, by rows.
 */
export function leftJacobian(
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
): void {
  // The matrix takes the place of the turn that it is read from.
  turnOfVector(x, y, z, out, at);
  leftJacobianOfTurn(x, y, z, out, at, out, at);
}
