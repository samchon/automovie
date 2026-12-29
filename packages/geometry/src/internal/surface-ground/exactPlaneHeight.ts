import {
  type IMotionKeyFraction,
  addMotionKeyFractions as add,
  multiplyMotionKeyFractions as multiply,
  toMotionKeyFraction as exact,
} from "../exact-polynomials/motionKeyFraction";

export function exactPlaneHeight(
  origin: number,
  slopeX: number,
  slopeZ: number,
  x: number,
  z: number,
): IMotionKeyFraction {
  return add(
    exact(origin),
    add(multiply(exact(slopeX), exact(x)), multiply(exact(slopeZ), exact(z))),
  );
}
