import type { IMassPiece } from "./IMassPiece";
import { isConstantPolynomial } from "./isConstantPolynomial";

/** Whether the movement over a piece is a straight line and two exponentials, or a swing. */
export function hasClosedMass(
  { bears, carry, press, arm, aside, outer, length }: IMassPiece,
): boolean {
  return bears && [carry, press, arm, aside.x, aside.z, outer.x, outer.y, outer.z].every(isConstantPolynomial) &&
    Math.abs(carry[0]! / arm[0]!) * length * length >= SMALL;
}

/** Below this square of the angle, cosh - 1 loses more digits than an integration does. */
const SMALL: number = 1e-4;
