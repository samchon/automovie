import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as multiply,
  scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { ARC_COMPONENTS } from "./ARC_COMPONENTS";

/** Rotate a point without rounding the centre before comparing a margin. */
export function rotateFractions(
  rotation: IAutoMovieQuaternion & { readonly [ARC_COMPONENTS]?: readonly IMotionKeyFraction[] },
  point: readonly IMotionKeyFraction[],
  inverse: boolean,
): readonly IMotionKeyFraction[] {
  const { x, y, z, w } = rotation;
  const exact = rotation[ARC_COMPONENTS];
  if (!exact && x === 0 && y === 0 && z === 0) return point;
  const axis: IMotionKeyFraction[] = exact ? exact.slice(0, 3) : [x, y, z].map(fraction);
  const scalar: IMotionKeyFraction = exact?.[3] ?? fraction(w);
  const real: IMotionKeyFraction = inverse ? scale(scalar, -1n) : scalar;
  const square: IMotionKeyFraction = axis.reduce(
    (sum, value) => add(sum, multiply(value, value)),
    multiply(real, real),
  );
  if (square.numerator === 0n) return point;
  const cross = (v: readonly IMotionKeyFraction[]): IMotionKeyFraction[] =>
    axis.map((_, i) => {
      const j: number = (i + 1) % 3;
      const k: number = (i + 2) % 3;
      return subtract(multiply(axis[j]!, v[k]!), multiply(axis[k]!, v[j]!));
    });
  const first: IMotionKeyFraction[] = cross(point);
  return cross(first).map((value, i) =>
    add(point[i]!, divide(scale(add(value, multiply(real, first[i]!)), 2n), square)),
  );
}
