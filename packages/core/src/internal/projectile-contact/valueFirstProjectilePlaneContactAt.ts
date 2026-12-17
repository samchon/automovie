import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneGap } from "./IFirstProjectilePlaneContactPlaneGap";

export function valueFirstProjectilePlaneContactAt(
  gap: IFirstProjectilePlaneContactPlaneGap,
  time: IMotionKeyFraction,
): IMotionKeyFraction {
  return addMotionKeyFractions(
    multiplyMotionKeyFractions(
      addMotionKeyFractions(
        multiplyMotionKeyFractions(gap.quadratic, time),
        gap.linear,
      ),
      time,
    ),
    gap.constant,
  );
}
