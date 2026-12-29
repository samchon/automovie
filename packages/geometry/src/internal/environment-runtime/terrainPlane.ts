import type { IAutoMovieHeightRule, IAutoMovieVector3 } from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as exact,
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
  const intercept = add(exactPlaneHeight(y, -slopeX, -slopeZ, x, z), exact(offset));
  const originHeight = round(intercept);
  // The exact translated intercept can overflow when stored in the world plane.
  if (Math.abs(originHeight) === Infinity)
    throw new RangeError("Terrain plane height at the world origin exceeds the finite range");
  // Rounding the world intercept shifts every height by the same amount.
  const difference = subtract(exact(originHeight), intercept);
  const shift = round(difference, difference.numerator < 0n ? -1 : 1);
  if (Math.abs(shift) > tolerance)
    tell(`Rounding the terrain plane at the world origin shifts its height by ${shift} m, beyond the ${tolerance} m tolerance`);
  return { kind: "plane", originHeight, slopeX, slopeZ };
}
