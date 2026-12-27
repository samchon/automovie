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
    gain: limits.gain / (factor * factor),
    braking: limits.braking / (factor * factor),
    jerk: limits.jerk / (factor * (factor * factor)),
  };
}
