import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { representableBinary64 } from "../binary64/representableBinary64";
import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import type { ITraveller } from "./ITraveller";
import { placedCentre } from "./placedCentre";
import { pointOffset } from "./pointOffset";
import { rotateFractions } from "./rotateFractions";
import { solidFrame } from "./solidFrame";

/** Read the normal and the point on the second solid only at a reportable time. */
export function readTravelWitness(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  time: number,
  workspace: () => ISurfaceGapWorkspace,
  out: ISurfaceGap,
): boolean {
  const a: IAutoMovieRigidTransform = first.place(time);
  const b: IAutoMovieRigidTransform = second.place(time);
  const forward: boolean = own.source.kind === "sphere";
  const shape: ITraveller.ISolid["source"] = forward ? other.source : own.source;
  if (own.source.kind !== "terrain" && other.source.kind !== "terrain" &&
      (forward || other.source.kind === "sphere") &&
      (shape.kind === "sphere" || shape.kind === "capsule" || shape.kind === "box" || shape.kind === "cylinder")) {
    // Project onto the same feature as the exact gap. Rounding either
    // world centre first can change the active face or erase the normal.
    const x: readonly IMotionKeyFraction[] = placedCentre(first, a.rotation, own.source.transform.position, time);
    const y: readonly IMotionKeyFraction[] = placedCentre(second, b.rotation, other.source.transform.position, time);
    const rotation: IAutoMovieRigidTransform["rotation"] = forward ? b.rotation : a.rotation;
    // The core is symmetric about the origin, so projection preserves
    // this first-to-second orientation in either argument order.
    const difference: IMotionKeyFraction[] = y.map((value, i) => subtractMotionKeyFractions(value, x[i]!));
    const local: readonly IMotionKeyFraction[] = shape.kind === "sphere" ? difference :
      rotateFractions(shape.transform.rotation, rotateFractions(rotation, difference, true), true);
    const [offset] = pointOffset(local, shape);
    const delta: readonly IMotionKeyFraction[] = shape.kind === "sphere" ? offset :
      rotateFractions(rotation, rotateFractions(shape.transform.rotation, offset, false), false);
    let largest: IMotionKeyFraction = MOTION_KEY_ZERO;
    for (const value of delta) {
      const size: IMotionKeyFraction = value.numerator < 0n ? scaleMotionKeyFraction(value, -1n) : value;
      if (compareMotionKeyFractions(size, largest) > 0) largest = size;
    }
    if (largest.numerator > 0n) {
      const scaled: number[] = delta.map((value) => roundMotionKeyFraction(divideMotionKeyFractions(value, largest)));
      const length: number = hypotBinary64(scaled[0]!, scaled[1]!, scaled[2]!);
      const radius: IMotionKeyFraction = other.source.kind === "sphere" || other.source.kind === "capsule"
        ? toMotionKeyFraction(other.source.radius) : MOTION_KEY_ZERO;
      for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
        const normal: number = scaled[i]! / length;
        const centre: IMotionKeyFraction = forward ? addMotionKeyFractions(x[i]!, delta[i]!) : y[i]!;
        out.normal[axis] = normal;
        out.pointB[axis] = roundMotionKeyFraction(subtractMotionKeyFractions(centre, multiplyMotionKeyFractions(radius, toMotionKeyFraction(normal))));
      }
      return [out.pointB.x, out.pointB.y, out.pointB.z].every(representableBinary64);
    }
  }
  const zero = { x: 0, y: 0, z: 0 };
  const one = solidFrame(own, placedCentre(first, a.rotation, zero, time), a.rotation);
  const two = solidFrame(other, placedCentre(second, b.rotation, zero, time), b.rotation);
  const relative: number[] = two.origin.map((coordinate, i) => roundMotionKeyFraction(subtractMotionKeyFractions(coordinate, one.origin[i]!)));
  if (!relative.every(representableBinary64)) return false;
  if (!readSurfaceGap(own.body, { position: zero, rotation: one.rotation }, other.body, {
    position: { x: relative[0]!, y: relative[1]!, z: relative[2]! }, rotation: two.rotation,
  }, Infinity, workspace(), out)) return false;
  for (const [i, key] of (["x", "y", "z"] as const).entries()) {
    if (!representableBinary64(out.pointB[key]) || !representableBinary64(out.normal[key])) return false;
    out.pointB[key] = roundMotionKeyFraction(addMotionKeyFractions(one.origin[i]!, toMotionKeyFraction(out.pointB[key])));
    if (!representableBinary64(out.pointB[key])) return false;
  }
  return true;
}
