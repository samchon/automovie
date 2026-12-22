import type { ISpringInertialState } from "./ISpringInertialState";
import { prepareInertialDecay } from "./prepareInertialDecay";

/**
 * Evaluate Bollo's overshoot-free duration-clamped quintic inertialization
 * purely from elapsed time `dt = t - t0` with zero frame-history state.
 *
 * Adapted from InertializationForUnity@2ee028f663 InertiaAlgorithm.cs:45-77
 * (BSD-3-Clause) using the remaining-time factorization `s^4 (b + c s)`.
 */
export function evaluateOvershootFreeInertialValue(
  offset: number,
  velocity: number,
  duration: number,
  dt: number,
): ISpringInertialState {
  const { end, b, c } = prepareInertialDecay(offset, velocity, duration, false);
  if (end <= 0 || dt >= end) return { offset: 0, velocity: 0, acceleration: 0 };
  const s: number = end - (dt > 0 ? dt : 0);
  const s2: number = s * s;
  const s3: number = s2 * s;
  const s4: number = s2 * s2;
  return {
    offset: s4 * (b + c * s),
    velocity: -s3 * (4 * b + 5 * c * s),
    acceleration: s2 * (12 * b + 20 * c * s),
  };
}
