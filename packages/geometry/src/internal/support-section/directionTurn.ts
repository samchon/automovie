import { orient2d } from "../binary64/orient2d";

/** Sign of the turn, including when the determinant has no binary64 magnitude. */
export function directionTurn(
  a: readonly [number, number],
  b: readonly [number, number],
): number {
  return Math.sign(orient2d(...a, ...b, 0, 0));
}
