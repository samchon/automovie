import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";

/** Rotate a point without rounding the centre before comparing a margin. */
export function rotateFractions(
  rotation: IAutoMovieQuaternion & { readonly arcComponents?: readonly IMotionKeyFraction[] },
  point: readonly IMotionKeyFraction[],
  inverse: boolean,
): readonly IMotionKeyFraction[] {
  const { x, y, z, w } = rotation;
  const exact = rotation.arcComponents;
  if (!exact && x === 0 && y === 0 && z === 0) return point;
  const axis: IMotionKeyFraction[] = exact ? exact.slice(0, 3) : [x, y, z].map(toMotionKeyFraction);
  const scalar: IMotionKeyFraction = exact?.[3] ?? toMotionKeyFraction(w);
  const real: IMotionKeyFraction = inverse ? scaleMotionKeyFraction(scalar, -1n) : scalar;
  const square: IMotionKeyFraction = axis.reduce(
    (sum, value) => addMotionKeyFractions(sum, multiplyMotionKeyFractions(value, value)),
    multiplyMotionKeyFractions(real, real),
  );
  if (square.numerator === 0n) return point;
  const cross = (v: readonly IMotionKeyFraction[]): IMotionKeyFraction[] =>
    axis.map((_, i) => {
      const j: number = (i + 1) % 3;
      const k: number = (i + 2) % 3;
      return subtractMotionKeyFractions(multiplyMotionKeyFractions(axis[j]!, v[k]!), multiplyMotionKeyFractions(axis[k]!, v[j]!));
    });
  const first: IMotionKeyFraction[] = cross(point);
  return cross(first).map((value, i) =>
    addMotionKeyFractions(point[i]!, divideMotionKeyFractions(scaleMotionKeyFraction(addMotionKeyFractions(value, multiplyMotionKeyFractions(real, first[i]!)), 2n), square)),
  );
}
