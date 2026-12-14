import type { IAutoMovieMotionInterval } from "@automovie/interface";

import {
  MOTION_KEY_ONE,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";
import type { IAffineCenterPath } from "./IAffineCenterPath";
import type { IAffineEntry } from "./IAffineEntry";
import type { Scalar } from "./Scalar";
import { difference } from "./difference";
import { dot } from "./dot";
import { encloseRoot } from "./encloseRoot";

/** The Jolt sphere cast with exact discriminant, order and endpoint signs. */
export function prepareAffineEntry(
  a: IAffineCenterPath,
  b: IAffineCenterPath,
  start: number,
  end: number,
  radiusSquare: Scalar,
): IAffineEntry | undefined {
  if (start >= end) return undefined;
  // Jolt Physics, MIT, Copyright 2021 Jorrit Rouwe, 7f019b736a52,
  // Jolt/Geometry/RaySphere.h. The relative ray meets the radius-sum sphere.
  const delta: FractionVector = difference(b.at(start)!, a.at(start)!);
  const velocity: FractionVector = difference(b.velocity, a.velocity);
  const aa: Scalar = dot(velocity, velocity);
  const bb: Scalar = scaleMotionKeyFraction(dot(delta, velocity), 2n);
  const cc: Scalar = subtractMotionKeyFractions(
    dot(delta, delta),
    radiusSquare,
  );
  if (aa.numerator === 0n || bb.numerator >= 0n || cc.numerator <= 0n)
    return undefined;
  const bbSquare: Scalar = multiplyMotionKeyFractions(bb, bb);
  const discriminant: Scalar = subtractMotionKeyFractions(
    bbSquare,
    scaleMotionKeyFraction(multiplyMotionKeyFractions(aa, cc), 4n),
  );
  if (discriminant.numerator < 0n) return undefined;
  const epoch: Scalar = toMotionKeyFraction(start);
  const vertex: Scalar = divideMotionKeyFractions(
    bb,
    scaleMotionKeyFraction(aa, -2n),
  );
  if (discriminant.numerator === 0n) {
    const root: Scalar = addMotionKeyFractions(epoch, vertex);
    const order: number = compareMotionKeyFractions(
      root,
      toMotionKeyFraction(end),
    );
    if (order > 0) return undefined;
    return {
      bracket: {
        start: roundMotionKeyFraction(root, -1),
        end: roundMotionKeyFraction(root, 1),
      },
      contact: order === 0 ? "touch" : "tangent",
      compare: (t: number): number =>
        compareMotionKeyFractions(toMotionKeyFraction(t), root),
    };
  }
  function compare(t: number): number {
    const u: Scalar = subtractMotionKeyFractions(toMotionKeyFraction(t), epoch);
    if (compareMotionKeyFractions(u, vertex) >= 0) return 1;
    const value: Scalar = addMotionKeyFractions(
      cc,
      multiplyMotionKeyFractions(
        u,
        addMotionKeyFractions(bb, multiplyMotionKeyFractions(aa, u)),
      ),
    );
    return value.numerator > 0n ? -1 : value.numerator < 0n ? 1 : 0;
  }
  const order: number = compare(end);
  if (order < 0) return undefined;
  // Jolt's stable quadratic root c/q, expressed with a bounded radical.
  const radical: Scalar = divideMotionKeyFractions(discriminant, bbSquare);
  const base: Scalar = divideMotionKeyFractions(
    scaleMotionKeyFraction(cc, -2n),
    bb,
  );
  function bound(direction: -1 | 1): number {
    const sqrt: Scalar = toMotionKeyFraction(
      sqrtMotionKeyFraction(radical, direction === -1 ? 1 : -1),
    );
    return roundMotionKeyFraction(
      addMotionKeyFractions(
        epoch,
        divideMotionKeyFractions(
          base,
          addMotionKeyFractions(MOTION_KEY_ONE, sqrt),
        ),
      ),
      direction,
    );
  }
  const bracket: IAutoMovieMotionInterval = encloseRoot(
    Math.max(start, bound(-1)),
    Math.min(end, bound(1)),
    compare,
  );
  return { bracket, contact: order === 0 ? "touch" : "crossing", compare };
}
