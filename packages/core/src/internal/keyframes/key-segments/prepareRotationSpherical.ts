import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import { inverse as inverseQuaternion } from "../../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../../rotation/quaternion/multiply";
import { normalize as normalizeQuaternion } from "../../rotation/quaternion/normalize";
import { prepareSlerp as prepareSlerpQuaternion } from "../../rotation/quaternion/prepareSlerp";
import { rotationVectorExp } from "../../rotation/rotationVectorExp";
import { rotationVectorLog } from "../../rotation/rotationVectorLog";
import type { IRotationSpan } from "./IRotationSpan";
import { affineMotionKeyFractions } from "./affineMotionKeyFractions";

interface ISphericalWeightsCacheEntry {
  readonly behind: IMotionKeyFraction | undefined;
  readonly beyond: IMotionKeyFraction | undefined;
  readonly weights: readonly ((u: number) => number)[] | undefined;
}

const SPHERICAL_WEIGHTS_CACHE: WeakMap<
  IMotionKeyFraction,
  ISphericalWeightsCacheEntry
> = new WeakMap();

/**
 * Godot 7c97c297793ce4711679491d34693a5719a79ebe, quaternion.cpp:217–251 and
 * math_funcs.h:385–405. Expand the guarded Barry–Goldman weights at preparation.
 */
export function prepareRotationSpherical(
  pre: IAutoMovieQuaternion,
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  post: IAutoMovieQuaternion,
  behind: IMotionKeyFraction | undefined,
  duration: IMotionKeyFraction,
  beyond: IMotionKeyFraction | undefined,
): IRotationSpan["at"] | undefined {
  const arc: (u: number) => IAutoMovieQuaternion =
    prepareSlerpQuaternion(a, b);
  // Barry–Goldman cubic weights depend solely on the adjacent clock spans, so
  // multi-bone curves sharing one clock reuse each span's expanded polynomials.
  const cached: ISphericalWeightsCacheEntry | undefined =
    SPHERICAL_WEIGHTS_CACHE.get(duration);
  let weights: readonly ((u: number) => number)[] | undefined;
  if (
    cached !== undefined &&
    cached.behind === behind &&
    cached.beyond === beyond
  ) {
    weights = cached.weights;
  } else {
    const hPre: IMotionKeyFraction = behind ?? MOTION_KEY_ZERO;
    const hPost: IMotionKeyFraction = beyond ?? MOTION_KEY_ZERO;
    const preShare: IMotionKeyFraction = divideMotionKeyFractions(
      hPre,
      addMotionKeyFractions(hPre, duration),
    );
    const postShare: IMotionKeyFraction = divideMotionKeyFractions(
      duration,
      addMotionKeyFractions(duration, hPost),
    );
    const left: IMotionKeyFraction =
      behind === undefined
        ? MOTION_KEY_ZERO
        : divideMotionKeyFractions(duration, behind);
    const right: IMotionKeyFraction =
      beyond === undefined
        ? MOTION_KEY_ZERO
        : divideMotionKeyFractions(duration, beyond);
    const computed: ((u: number) => number)[] = [];
    let overflowed: boolean = false;
    for (let i: number = 0; i < 4; ++i) {
      const unit: IMotionKeyFraction[] = [
        MOTION_KEY_ZERO,
        MOTION_KEY_ZERO,
        MOTION_KEY_ZERO,
        MOTION_KEY_ZERO,
      ];
      unit[i] = MOTION_KEY_ONE;
      const [p, f, t, q]: IMotionKeyFraction[] = unit;
      const a1: IMotionKeyFraction[] =
        behind === undefined
          ? [p!]
          : affineMotionKeyFractions([p!], [f!], MOTION_KEY_ONE, left);
      const a2: IMotionKeyFraction[] = affineMotionKeyFractions(
        [f!],
        [t!],
        MOTION_KEY_ZERO,
        MOTION_KEY_ONE,
      );
      const a3: IMotionKeyFraction[] =
        beyond === undefined
          ? [q!]
          : affineMotionKeyFractions(
              [t!],
              [q!],
              scaleMotionKeyFraction(right, -1n),
              right,
            );
      const b1: IMotionKeyFraction[] = affineMotionKeyFractions(
        a1,
        a2,
        preShare,
        subtractMotionKeyFractions(MOTION_KEY_ONE, preShare),
      );
      const b2: IMotionKeyFraction[] = affineMotionKeyFractions(
        a2,
        a3,
        MOTION_KEY_ZERO,
        postShare,
      );
      const coefficients: number[] = affineMotionKeyFractions(b1, b2, MOTION_KEY_ZERO, MOTION_KEY_ONE).map(
        (coefficient: IMotionKeyFraction): number =>
          roundMotionKeyFraction(coefficient),
      );
      if (
        coefficients.some(
          (value: number): boolean => Math.abs(value) > Number.MAX_VALUE / 64,
        )
      ) {
        overflowed = true;
        break;
      }
      const c0: number = coefficients[0]!;
      const c1: number = coefficients[1]!;
      const c2: number = coefficients[2]!;
      const c3: number = coefficients[3]!;
      computed.push((u: number): number => c0 + u * (c1 + u * (c2 + u * c3)));
    }
    weights = overflowed ? undefined : computed;
    if (cached === undefined)
      SPHERICAL_WEIGHTS_CACHE.set(duration, { behind, beyond, weights });
  }
  if (weights === undefined) return undefined;
  const controls: readonly IAutoMovieQuaternion[] = [pre, a, b, post];
  return (u: number): IAutoMovieQuaternion => {
    const blend: IAutoMovieQuaternion = arc(u);
    const inverse: IAutoMovieQuaternion =
      inverseQuaternion(blend);
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const [i, control] of controls.entries()) {
      const weight: number = weights[i]!(u);
      if (weight === 0) continue;
      const log: IAutoMovieVector3 = rotationVectorLog(
        multiplyQuaternion(inverse, control),
      );
      x += weight * log.x;
      y += weight * log.y;
      z += weight * log.z;
    }
    return normalizeQuaternion(
      multiplyQuaternion(blend, rotationVectorExp({ x, y, z })),
    );
  };
}
