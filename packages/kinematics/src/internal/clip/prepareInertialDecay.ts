import type { IInertialDecay } from "./IInertialDecay";

/**
 * Clamp the quintic inertialization duration to prevent zero-crossing overshoot
 * when the offset and velocity already point toward zero.
 *
 * Adapted from InertializationForUnity@2ee028f663 InertiaAlgorithm.cs:45-49 (BSD-3-Clause).
 */
export function clampInertialDuration(
  offset: number,
  velocity: number,
  duration: number,
): number {
  return offset * velocity < 0
    ? Math.min(duration, (-5 * offset) / velocity)
    : duration;
}

/**
 * Fit the quintic inertialization decay of an offset and velocity.
 *
 * Adapted from InertializationForUnity@2ee028f663 InertiaAlgorithm.cs:45-77 (BSD-3-Clause)
 * using Bollo's factored remaining-time form `s^4 (b + c s)`.
 */
export function prepareInertialDecay(
  offset: number,
  velocity: number,
  duration: number,
  through: boolean | undefined,
): IInertialDecay {
  if (duration <= 0)
    throw new Error("Inertialization needs a positive duration");
  const end: number = through ? duration : clampInertialDuration(offset, velocity, duration);
  if (end <= 0) return { end: 0, b: 0, c: 0 };
  const end4: number = end * end * end * end;
  return {
    end,
    b: (5 * offset + velocity * end) / end4,
    c: -(4 * offset + velocity * end) / (end4 * end),
  };
}
