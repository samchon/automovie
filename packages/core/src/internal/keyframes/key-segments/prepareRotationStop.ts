import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  minMotionKeyFraction,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { QUATERNION_NLERP_DOT_THRESHOLD } from "../../rotation/QUATERNION_NLERP_DOT_THRESHOLD";
import { dot as dotQuaternion } from "../../rotation/quaternion/dot";
import { prepareSlerp as prepareSlerpQuaternion } from "../../rotation/quaternion/prepareSlerp";
import { create } from "../../vectors/vector3/create";
import { prepareMinimumJerk } from "../motion-sampling/prepareMinimumJerk";
import type { IRotationSpan } from "./IRotationSpan";
import { dotMotionKeyFractions } from "./dotMotionKeyFractions";
import { rotationParentImaginary } from "./rotationParentImaginary";

/** Flash–Hogan minimum jerk over the same signed chord or sine-weighted arc. */
export function prepareRotationStop(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  h: IMotionKeyFraction,
): IRotationSpan {
  const arc: (u: number) => IAutoMovieQuaternion =
    prepareSlerpQuaternion(a, b);
  const minimumJerkShare: (u: number) => number = prepareMinimumJerk().share;
  const at = (u: number): IAutoMovieQuaternion => arc(minimumJerkShare(u));
  const cosine: number = dotQuaternion(a, b);
  const chord: boolean = cosine > QUATERNION_NLERP_DOT_THRESHOLD;
  const theta: number = chord ? 0 : Math.acos(cosine);
  const sine: number = chord ? 1 : Math.sin(theta);
  const left: readonly IMotionKeyFraction[] = [a.x, a.y, a.z, a.w].map(
    toMotionKeyFraction,
  );
  const right: readonly IMotionKeyFraction[] = [b.x, b.y, b.z, b.w].map(
    toMotionKeyFraction,
  );
  const aa: IMotionKeyFraction = dotMotionKeyFractions(left, left);
  const bb: IMotionKeyFraction = dotMotionKeyFractions(right, right);
  const ab: IMotionKeyFraction = dotMotionKeyFractions(left, right);
  const cross: readonly IMotionKeyFraction[] = rotationParentImaginary(
    left,
    right,
  );
  const crossSquared: IMotionKeyFraction = dotMotionKeyFractions(cross, cross);
  if (crossSquared.numerator === 0n)
    return { restsAtEnds: true, at, rate: (): IAutoMovieVector3 => create(), peak: 0, speedBound: 0 };

  // Q = normalize(a f + b g). The exact normalized-weight derivative is
  // 2 Im(b conj(a)) (f g' - g f') / |a f + b g|² in parent coordinates.
  const wronskian: number = chord ? 1 : theta / sine;
  const gain: IMotionKeyFraction = divideMotionKeyFractions(
    scaleMotionKeyFraction(toMotionKeyFraction(wronskian), 15n, 4n),
    h,
  );
  const scaled: IMotionKeyFraction[] = cross.map(
    (value: IMotionKeyFraction): IMotionKeyFraction =>
      multiplyMotionKeyFractions(value, gain),
  );
  const [x, y, z]: number[] = scaled.map((value: IMotionKeyFraction): number =>
    roundMotionKeyFraction(value),
  );
  const l: number = roundMotionKeyFraction(aa);
  const r: number = roundMotionKeyFraction(bb);
  const d: number = roundMotionKeyFraction(ab);
  function norm(s: number): number {
    const f: number = chord ? 1 - s : Math.sin((1 - s) * theta) / sine;
    const g: number = chord ? s : Math.sin(s * theta) / sine;
    return f * (l * f + d * g) + g * (d * f + r * g);
  }

  // Positive weights sum to at least one. Project on a + b to bound the
  // norm below, and use theta / sin(theta) <= 2 on [0, pi/2].
  const m: IMotionKeyFraction = minMotionKeyFraction(
    addMotionKeyFractions(aa, ab),
    addMotionKeyFractions(bb, ab),
  );
  const k: IMotionKeyFraction = addMotionKeyFractions(
    addMotionKeyFractions(aa, bb),
    scaleMotionKeyFraction(ab, 2n),
  );
  const multiplier: IMotionKeyFraction = divideMotionKeyFractions(
    scaleMotionKeyFraction(k, chord ? 15n : 30n, 4n),
    multiplyMotionKeyFractions(h, multiplyMotionKeyFractions(m, m)),
  );
  const bound: number = sqrtMotionKeyFraction(
    multiplyMotionKeyFractions(
      crossSquared,
      multiplyMotionKeyFractions(multiplier, multiplier),
    ),
    1,
  );
  // Rounding the exact bound can overflow binary64.
  const speedBound: number | undefined = bound === Infinity ? undefined : bound;

  const rate: IRotationSpan["rate"] =
    speedBound !== undefined &&
    ![x!, y!, z!].some((value: number): boolean => Math.abs(value) === Infinity)
      ? (u: number): IAutoMovieVector3 => {
          const w: number = u * (1 - u);
          const factor: number = (16 * w * w) / norm(minimumJerkShare(u));
          return { x: x! * factor, y: y! * factor, z: z! * factor };
        }
      : undefined;

  // The midpoint is the analytic stop maximum for unit endpoints. This
  // numerical estimate uses the prepared branch and normalization at it.
  const midpointNorm: IMotionKeyFraction = toMotionKeyFraction(norm(0.5));
  const peak: number = sqrtMotionKeyFraction(
    divideMotionKeyFractions(
      dotMotionKeyFractions(scaled, scaled),
      multiplyMotionKeyFractions(midpointNorm, midpointNorm),
    ),
    0,
  );
  return {
    restsAtEnds: true,
    at,
    rate,
    speedBound,
    // Rounding the exact peak can overflow binary64.
    peak: peak === Infinity ? undefined : peak,
  };
}
