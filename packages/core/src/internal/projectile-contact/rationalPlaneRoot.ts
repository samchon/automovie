import {
  compareMotionKeyFractions,
  roundMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IFirstProjectilePlaneContactPlaneCrossing } from "./IFirstProjectilePlaneContactPlaneCrossing";

/** A rational root can be rounded directly in both directions. */
export function rationalPlaneRoot(
  root: IMotionKeyFraction,
  type: "entry" | "tangent",
  begin: IMotionKeyFraction,
  close: IMotionKeyFraction,
  includeEnd: boolean,
): IFirstProjectilePlaneContactPlaneCrossing | undefined {
  const right: number = compareMotionKeyFractions(root, close);
  if (
    compareMotionKeyFractions(root, begin) <= 0 ||
    right > 0 ||
    (right === 0 && !includeEnd)
  )
    return undefined;
  return {
    type,
    bracket: {
      start: roundMotionKeyFraction(root, -1),
      end: roundMotionKeyFraction(root, 1),
    },
  };
}
