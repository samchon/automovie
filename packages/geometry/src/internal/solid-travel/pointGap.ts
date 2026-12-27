import type { IAutoMovieRigidTransform } from "@automovie/interface";

import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { cylinderGap } from "./cylinderGap";
import { placedCentre } from "./placedCentre";
import { pointOffset } from "./pointOffset";
import { rotateFractions } from "./rotateFractions";
import { roundedSphereGap } from "./roundedSphereGap";

/**
 * Measure the separation of a sphere from a point, a segment or a box.
 *
 * Express its centre in the other's axes. Keep the interpolated translation
 * exact even when the rounded world points lose their relative displacement.
 * Return the signed gap rounded once, and its exact order against the margin.
 */
export function pointGap(
  a: ITraveller,
  own: ITraveller.ISolid,
  first: IAutoMovieRigidTransform,
  b: ITraveller,
  other: ITraveller.ISolid,
  second: IAutoMovieRigidTransform,
  time: number,
  margin: number,
): readonly [gap: number, sign: number] | null {
  if (own.source.kind !== "sphere")
    return other.source.kind === "sphere"
      ? pointGap(b, other, second, a, own, first, time, margin)
      : null;
  const shape: ITraveller.ISolid["source"] = other.source;
  if (shape.kind !== "sphere" && shape.kind !== "box" && shape.kind !== "capsule" && shape.kind !== "cylinder") return null;
  const left: readonly IMotionKeyFraction[] = placedCentre(a, first.rotation, own.source.transform.position, time);
  const right: readonly IMotionKeyFraction[] = placedCentre(b, second.rotation, shape.transform.position, time);
  const delta: readonly IMotionKeyFraction[] = left.map((value, i) => subtract(value, right[i]!));
  const local: readonly IMotionKeyFraction[] = shape.kind === "sphere" ? delta :
    rotateFractions(shape.transform.rotation, rotateFractions(second.rotation, delta, true), true);
  if (shape.kind === "cylinder")
    return cylinderGap(local, shape.radius, shape.halfLength, own.source.radius, margin);
  const [offset, inside] = pointOffset(local, shape);
  const radii: IMotionKeyFraction = add(fraction(own.source.radius),
    shape.kind === "box" ? MOTION_KEY_ZERO : fraction(shape.radius));
  if (inside.numerator < 0n) return [round(subtract(inside, radii)), -1];
  let square: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (const value of offset) square = add(square, multiply(value, value));
  const limit: IMotionKeyFraction = add(radii, fraction(margin));
  return [roundedSphereGap(square, radii), compare(square, multiply(limit, limit))];
}
