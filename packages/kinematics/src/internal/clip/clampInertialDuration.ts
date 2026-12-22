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
