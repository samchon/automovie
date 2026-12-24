import { determinantMatrix3 } from "../matrix/matrixDifferentials/determinantMatrix3";

/** The cross product of two plane directions, with its exact sign. */
export function directionTurn(
  a: readonly [number, number],
  b: readonly [number, number],
): number {
  return determinantMatrix3([a[0], a[1], 0, b[0], b[1], 0, 0, 0, 1]);
}
