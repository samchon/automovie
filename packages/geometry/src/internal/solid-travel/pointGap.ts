import type { IAutoMovieRigidTransform } from "@automovie/interface";

import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { cylinderGap } from "./cylinderGap";
import { placedCentre } from "./placedCentre";
import { pointOffset } from "./pointOffset";
import { rotateFractions } from "./rotateFractions";
import { roundedSphereGap } from "./roundedSphereGap";

/**
 * Measure a sphere against a primitive, or a box parallel to a cylinder.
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
  if (own.source.kind === "box" && other.source.kind === "cylinder")
    return pointGap(b, other, second, a, own, first, time, margin);
  if (own.source.kind === "cylinder" && other.source.kind === "box") {
    // Along a box axis, projection onto the box independently minimizes
    // both the cap height and the distance to the cylinder axis.
    const box = other.source;
    const local = (v: readonly IMotionKeyFraction[]) =>
      rotateFractions(box.transform.rotation, rotateFractions(second.rotation, v, true), true);
    const axis = local(rotateFractions(first.rotation, rotateFractions(own.source.transform.rotation,
      [MOTION_KEY_ZERO, MOTION_KEY_ONE, MOTION_KEY_ZERO], false), false));
    if (axis[0]!.numerator !== 0n || axis[2]!.numerator !== 0n) return null;
    const x = placedCentre(a, first.rotation, own.source.transform.position, time);
    const y = placedCentre(b, second.rotation, box.transform.position, time);
    const [offset] = pointOffset(local(x.map((v, i) => subtractMotionKeyFractions(v, y[i]!))), box);
    const gap = cylinderGap(offset, own.source.radius, own.source.halfLength, 0, margin);
    // Inside, the projection need not give the shortest separating shift.
    return gap[0] > 0 ? gap : null;
  }
  if (own.source.kind !== "sphere")
    return other.source.kind === "sphere"
      ? pointGap(b, other, second, a, own, first, time, margin)
      : null;
  const shape: ITraveller.ISolid["source"] = other.source;
  if (shape.kind !== "sphere" && shape.kind !== "box" && shape.kind !== "capsule" && shape.kind !== "cylinder") return null;
  const left: readonly IMotionKeyFraction[] = placedCentre(a, first.rotation, own.source.transform.position, time);
  const right: readonly IMotionKeyFraction[] = placedCentre(b, second.rotation, shape.transform.position, time);
  const delta: readonly IMotionKeyFraction[] = left.map((value, i) => subtractMotionKeyFractions(value, right[i]!));
  const local: readonly IMotionKeyFraction[] = shape.kind === "sphere" ? delta :
    rotateFractions(shape.transform.rotation, rotateFractions(second.rotation, delta, true), true);
  if (shape.kind === "cylinder")
    return cylinderGap(local, shape.radius, shape.halfLength, own.source.radius, margin);
  const [offset, inside] = pointOffset(local, shape);
  const radii: IMotionKeyFraction = addMotionKeyFractions(toMotionKeyFraction(own.source.radius),
    shape.kind === "box" ? MOTION_KEY_ZERO : toMotionKeyFraction(shape.radius));
  if (inside.numerator < 0n) return [roundMotionKeyFraction(subtractMotionKeyFractions(inside, radii)), -1];
  let square: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (const value of offset) square = addMotionKeyFractions(square, multiplyMotionKeyFractions(value, value));
  const limit: IMotionKeyFraction = addMotionKeyFractions(radii, toMotionKeyFraction(margin));
  return [roundedSphereGap(square, radii), compareMotionKeyFractions(square, multiplyMotionKeyFractions(limit, limit))];
}
