import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

export function exactPlaneHeight(
  origin: number,
  slopeX: number,
  slopeZ: number,
  x: number,
  z: number,
): IMotionKeyFraction {
  return addMotionKeyFractions(
    toMotionKeyFraction(origin),
    addMotionKeyFractions(multiplyMotionKeyFractions(toMotionKeyFraction(slopeX), toMotionKeyFraction(x)), multiplyMotionKeyFractions(toMotionKeyFraction(slopeZ), toMotionKeyFraction(z))),
  );
}
