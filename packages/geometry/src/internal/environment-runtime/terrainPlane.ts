import type { IAutoMovieHeightRule, IAutoMovieVector3 } from "@automovie/interface";

import {
  addMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { exactPlaneHeight } from "../surface-ground/exactPlaneHeight";

export function terrainPlane(
  { x, y, z }: IAutoMovieVector3,
  offset: number,
  slopeX: number,
  slopeZ: number,
  tolerance: number,
  tell: (reason: string) => void,
): IAutoMovieHeightRule.IPlane {
  const intercept = addMotionKeyFractions(exactPlaneHeight(y, -slopeX, -slopeZ, x, z), toMotionKeyFraction(offset));
  const originHeight = roundMotionKeyFraction(intercept);
  // The exact translated intercept can overflow when stored in the world plane.
  if (Math.abs(originHeight) === Infinity)
    throw new RangeError("Terrain plane height at the world origin exceeds the finite range");
  // Rounding the world intercept shifts every height by the same amount.
  const difference = subtractMotionKeyFractions(toMotionKeyFraction(originHeight), intercept);
  const shift = roundMotionKeyFraction(difference, difference.numerator < 0n ? -1 : 1);
  if (Math.abs(shift) > tolerance)
    tell(`Rounding the terrain plane at the world origin shifts its height by ${shift} m, beyond the ${tolerance} m tolerance`);
  return { kind: "plane", originHeight, slopeX, slopeZ };
}
