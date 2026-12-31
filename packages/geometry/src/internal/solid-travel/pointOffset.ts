import type { IAutoMovieRigSolid } from "@automovie/interface";

import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/**
 * Return the vector from the nearest core point to a sphere centre in the
 * core's local frame. Box readings also use the signed depth to the
 * nearest face. A cylinder measures its depth separately in cylinderGap.
 */
export function pointOffset(
  local: readonly IMotionKeyFraction[],
  shape: Extract<IAutoMovieRigSolid, { kind: "box" | "capsule" | "sphere" | "cylinder" }>,
): readonly [offset: readonly IMotionKeyFraction[], inside: IMotionKeyFraction] {
  if (shape.kind === "sphere") return [local, MOTION_KEY_ZERO];
  if (shape.kind === "cylinder") {
    // For a rim witness project in the radial plane independently of
    // the cap. Rationalize 1 - r / length to retain a tiny positive leg.
    const x: IMotionKeyFraction = local[0]!;
    const y: IMotionKeyFraction = local[1]!;
    const z: IMotionKeyFraction = local[2]!;
    const square: IMotionKeyFraction = addMotionKeyFractions(multiplyMotionKeyFractions(x, x), multiplyMotionKeyFractions(z, z));
    const radius: IMotionKeyFraction = toMotionKeyFraction(shape.radius);
    const excess: IMotionKeyFraction = subtractMotionKeyFractions(square, multiplyMotionKeyFractions(radius, radius));
    const height: IMotionKeyFraction = subtractMotionKeyFractions(abs(y), toMotionKeyFraction(shape.halfLength));
    let factor: IMotionKeyFraction = MOTION_KEY_ZERO;
    if (excess.numerator > 0n) {
      const size: IMotionKeyFraction = compareMotionKeyFractions(abs(x), abs(z)) > 0 ? abs(x) : abs(z);
      const normalized: IMotionKeyFraction = divideMotionKeyFractions(square, multiplyMotionKeyFractions(size, size));
      const length: IMotionKeyFraction = multiplyMotionKeyFractions(size, toMotionKeyFraction(sqrtMotionKeyFraction(normalized, 0)));
      factor = divideMotionKeyFractions(excess, multiplyMotionKeyFractions(length, addMotionKeyFractions(length, radius)));
    }
    return [[multiplyMotionKeyFractions(x, factor), height.numerator <= 0n ? MOTION_KEY_ZERO :
      y.numerator < 0n ? scaleMotionKeyFraction(height, -1n) : height, multiplyMotionKeyFractions(z, factor)], MOTION_KEY_ZERO];
  }
  const offset: IMotionKeyFraction[] = [];
  let inside: IMotionKeyFraction | undefined;
  for (const [i, key] of (["x", "y", "z"] as const).entries()) {
    const extent: number = shape.kind === "box" ? shape.halfExtents[key]
      : key === "y" ? shape.halfLength : 0;
    const x: IMotionKeyFraction = local[i]!;
    const excess: IMotionKeyFraction = subtractMotionKeyFractions(abs(x), toMotionKeyFraction(extent));
    offset.push(excess.numerator <= 0n ? MOTION_KEY_ZERO : x.numerator < 0n ? scaleMotionKeyFraction(excess, -1n) : excess);
    if (inside === undefined || compareMotionKeyFractions(inside, excess) < 0) inside = excess;
  }
  return [offset, inside!.numerator < 0n ? inside! : MOTION_KEY_ZERO];
}

function abs(value: IMotionKeyFraction): IMotionKeyFraction {
  return value.numerator < 0n ? scaleMotionKeyFraction(value, -1n) : value;
}
