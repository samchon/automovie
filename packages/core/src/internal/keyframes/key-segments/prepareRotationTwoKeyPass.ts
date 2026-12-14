import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import {
  divideMotionKeyFractions,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { create } from "../../vectors/vector3/create";
import type { IRotationSpan } from "./IRotationSpan";
import { dotMotionKeyFractions } from "./dotMotionKeyFractions";
import { rotationParentImaginary } from "./rotationParentImaginary";

/**
 * Certify a two-key pass rotation's rate, peak and speed bound when both
 * endpoint logs share one chart.
 */
export function prepareRotationTwoKeyPass(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  h: IMotionKeyFraction,
  span: IRotationSpan,
): IRotationSpan {
  const left: readonly IMotionKeyFraction[] = [a.x, a.y, a.z, a.w].map(
    toMotionKeyFraction,
  );
  const right: readonly IMotionKeyFraction[] = [b.x, b.y, b.z, b.w].map(
    toMotionKeyFraction,
  );
  const along: IMotionKeyFraction = dotMotionKeyFractions(left, right);
  // The signed preblend has positive weights in the open span. Both
  // endpoint logs stay in one chart if their exact mutual dot is nonnegative.
  // Rounded hemisphere alignment alone can hide a small negative dot.
  if (along.numerator < 0n) return span;

  const cross: readonly IMotionKeyFraction[] = rotationParentImaginary(
    left,
    right,
  );
  const crossSquared: IMotionKeyFraction = dotMotionKeyFractions(cross, cross);
  if (crossSquared.numerator === 0n)
    return { ...span, restsAtEnds: true, rate: (): IAutoMovieVector3 => create(), peak: 0, speedBound: 0 };

  // Godot's clamped neighbors repeat A and B. The guarded Barry–Goldman
  // weights add to one and B's total is u² + 2u²(1-u). The two logs commute,
  // canceling the preblend angle for either SLERP or the normalized chord.
  // The resulting angle share is 3u²-2u³, whose derivative peaks at 3/2.
  // Im(B conj(A)) points along the turn axis in the parent frame.
  const tangentGain: IMotionKeyFraction | undefined =
    along.numerator > 0n
      ? divideMotionKeyFractions(
          makeMotionKeyFraction(3n),
          multiplyMotionKeyFractions(h, along),
        )
      : undefined;
  // The binary64 value immediately above pi gives an exact rational cap.
  const piBound: number = roundMotionKeyFraction(
    divideMotionKeyFractions(
      scaleMotionKeyFraction(toMotionKeyFraction(3.1415926535897936), 3n, 2n),
      h,
    ),
    1,
  );
  // Bound the exact angle independently of libm: angle <= pi and
  // atan(s / c) <= s / c for s = |Im(B conj(A))| and c > 0.
  const tangentBound: number =
    tangentGain === undefined
      ? piBound
      : sqrtMotionKeyFraction(
          multiplyMotionKeyFractions(
            crossSquared,
            multiplyMotionKeyFractions(tangentGain, tangentGain),
          ),
          1,
        );
  const bound: number = Math.min(piBound, tangentBound);
  const resting: IRotationSpan = { ...span, restsAtEnds: true };
  // Rounding the exact bound can overflow binary64.
  if (bound === Infinity) return resting;

  const length: number = sqrtMotionKeyFraction(crossSquared, 0);
  // The small-angle limit avoids underflow before dividing by the clock span.
  // Here c is near one, and 0 <= x - atan(x) <= x³/3 for x = s/c.
  const gain: IMotionKeyFraction =
    length < powBinary64(2, -27) && tangentGain !== undefined
      ? tangentGain
      : divideMotionKeyFractions(
          scaleMotionKeyFraction(
            toMotionKeyFraction(
              Math.atan2(length, roundMotionKeyFraction(along)) / length,
            ),
            3n,
          ),
          h,
        );
  const midpoint: number[] = cross.map((value: IMotionKeyFraction): number =>
    roundMotionKeyFraction(multiplyMotionKeyFractions(value, gain)),
  );
  if (midpoint.some((value: number): boolean => Math.abs(value) === Infinity))
    return resting;
  const rounded: IMotionKeyFraction[] = midpoint.map(toMotionKeyFraction);
  const roundedSquared: IMotionKeyFraction = dotMotionKeyFractions(
    rounded,
    rounded,
  );
  // Also enclose the norm of the rounded rate vector. Scaling by [0, 1]
  // cannot increase any component's magnitude after binary64 rounding.
  const speedBound: number = Math.max(
    bound,
    sqrtMotionKeyFraction(roundedSquared, 1),
  );
  if (speedBound === Infinity) return resting;
  const [x, y, z]: number[] = midpoint;
  return {
    ...resting,
    rate: (u: number): IAutoMovieVector3 => {
      const share: number = Math.min(1, 4 * (u * (1 - u)));
      return { x: x! * share, y: y! * share, z: z! * share };
    },
    peak: sqrtMotionKeyFraction(roundedSquared, 0),
    speedBound,
  };
}
