import {
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";
import { add } from "./add";
import { dot } from "./dot";
import { scale } from "./scale";

/**
 * Move a point of a bounded half-space intersection along a direction until the
 * first plane stops it. Undefined when no plane faces the direction.
 */
export function slideToPlane(
  planes: readonly IPlane[],
  point: IPoint,
  direction: IPoint,
): IPoint | undefined {
  let nearest: Scalar | undefined;
  for (const plane of planes) {
    const speed: Scalar = dot(plane.normal, direction);
    if (speed.numerator <= 0n) continue;
    const distance: Scalar = divideMotionKeyFractions(
      subtractMotionKeyFractions(plane.offset, dot(plane.normal, point)),
      speed,
    );
    if (
      nearest === undefined ||
      compareMotionKeyFractions(distance, nearest) < 0
    )
      nearest = distance;
  }
  return nearest === undefined
    ? undefined
    : add(point, scale(direction, nearest));
}
