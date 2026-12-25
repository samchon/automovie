import type { IStraightLimits } from "./IStraightLimits";

/**
 * Limits under which the same course takes longer by a factor.
 *
 * @param floor Speed that is there at an end and cannot be lowered.
 */
export function slowLimits(
  limits: IStraightLimits,
  factor: number,
  floor: number,
): IStraightLimits {
  return {
    ...limits,
    speed: Math.max(floor, limits.speed / factor),
    gain: limits.gain / factor ** 2,
    braking: limits.braking / factor ** 2,
    jerk: limits.jerk / (factor * factor ** 2),
  };
}
