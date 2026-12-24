import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  divideMotionKeyFractions as divide,
  toMotionKeyFraction as fraction,
  multiplyMotionKeyFractions as mul,
  roundMotionKeyFraction as round,
  sqrtMotionKeyFraction as sqrt,
  subtractMotionKeyFractions as sub,
  MOTION_KEY_ZERO as zero,
  type IMotionKeyFraction as F,
} from "../exact-polynomials/motionKeyFraction";
import type { IGjkInterval } from "../physical-shape/gjk/IGjkInterval";
import type { IClearanceSolid } from "./IClearanceSolid";

// JoltPhysics 7f019b736a Jolt/Geometry/RaySphere.h:54-93 and
// UnitTests/Geometry/GJKTests.cpp:151-199. Enter from positive infinity,
// so the larger signed root wins. An exact discriminant retains tangencies.
export function sphereClearance(
  moving: IClearanceSolid, fixed: IClearanceSolid, direction: IAutoMovieVector3, gap: number,
): IGjkInterval | null {
  const radius: F = add(
    add(fraction(moving.radius), fraction(fixed.radius)),
    fraction(gap),
  );
  let speed: F = zero;
  let projection: F = zero;
  let squared: F = zero;
  for (const key of ["x", "y", "z"] as const) {
    const axis: F = fraction(direction[key]);
    const delta: F = sub(
      fraction(fixed.points[0]![key]),
      fraction(moving.points[0]![key]),
    );
    speed = add(speed, mul(axis, axis));
    projection = add(projection, mul(delta, axis));
    squared = add(squared, mul(delta, delta));
  }
  const center: F = divide(projection, speed);
  const width: F = sub(
    mul(center, center),
    divide(sub(squared, mul(radius, radius)), speed),
  );
  if (width.numerator < 0n) return null;
  const high: number = sqrt(width, 1);
  // Exact fraction square root can overflow binary64 to Infinity.
  if (high === Infinity)
    throw new RangeError(`Unrepresentable contact of ${moving.name} with ${fixed.name}`);
  return [
    round(add(center, fraction(sqrt(width, -1))), -1),
    round(add(center, fraction(high)), 1),
  ];
}
