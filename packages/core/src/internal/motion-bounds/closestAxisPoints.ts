import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
} from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";
import type { IAxis } from "./IAxis";
import type { Scalar } from "./Scalar";
import { addScaled } from "./addScaled";
import { difference } from "./difference";
import { dot } from "./dot";
import { unit } from "./unit";

/** Find the closest points of two capsule axes, including point axes. */
export function closestAxisPoints(
  a: IAxis,
  b: IAxis,
): readonly [FractionVector, FractionVector] {
  // FCL's closestPtSegmentSegment uses Ericson's bounded segment minimizer.
  // Use its exact determinant and end tests instead of rounding an axis away.
  // https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/narrowphase/detail/primitive_shape_algorithm/capsule_capsule-inl.h#L79-L155
  const left: FractionVector = difference(a.end, a.start);
  const right: FractionVector = difference(b.end, b.start);
  const between: FractionVector = difference(a.start, b.start);
  const sizeA: Scalar = dot(left, left);
  const sizeB: Scalar = dot(right, right);
  const fromB: Scalar = dot(right, between);
  if (sizeA.numerator === 0n)
    return [
      a.start,
      sizeB.numerator === 0n
        ? b.start
        : addScaled(b.start, right, unit(divideMotionKeyFractions(fromB, sizeB))),
    ];
  const fromA: Scalar = dot(left, between);
  const oppositeA: Scalar = scaleMotionKeyFraction(fromA, -1n);
  if (sizeB.numerator === 0n)
    return [
      addScaled(a.start, left, unit(divideMotionKeyFractions(oppositeA, sizeA))),
      b.start,
    ];

  const coupling: Scalar = dot(left, right);
  const determinant: Scalar = subtractMotionKeyFractions(
    multiplyMotionKeyFractions(sizeA, sizeB),
    multiplyMotionKeyFractions(coupling, coupling),
  );
  let u: Scalar =
    determinant.numerator === 0n
      ? MOTION_KEY_ZERO
      : unit(
          divideMotionKeyFractions(
            subtractMotionKeyFractions(
              multiplyMotionKeyFractions(coupling, fromB),
              multiplyMotionKeyFractions(fromA, sizeB),
            ),
            determinant,
          ),
        );
  let v: Scalar = divideMotionKeyFractions(
    addMotionKeyFractions(multiplyMotionKeyFractions(coupling, u), fromB),
    sizeB,
  );
  if (v.numerator < 0n || v.numerator > v.denominator) {
    v = unit(v);
    u = unit(
      divideMotionKeyFractions(subtractMotionKeyFractions(multiplyMotionKeyFractions(coupling, v), fromA), sizeA),
    );
  }
  return [addScaled(a.start, left, u), addScaled(b.start, right, v)];
}
