import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingTrack } from "./ITimingTrack";

/** The limits of curves with a constant slope as limits of their parameter. */
export function straightLimits(
  tracks: readonly ITimingTrack[],
  slopes: readonly number[],
): IStraightLimits {
  let limits: IStraightLimits = {
    speed: Infinity,
    speedTrack: -1,
    gain: Infinity,
    gainTrack: -1,
    braking: Infinity,
    brakingTrack: -1,
    jerk: Infinity,
    jerkTrack: -1,
  };
  tracks.forEach((
    { index, speed, gain, braking, jerk }: ITimingTrack,
    at: number,
  ): void => {
    const slope: number = slopes[at];
    if (slope === 0) return;
    if (speed / slope < limits.speed)
      limits = { ...limits, speed: speed / slope, speedTrack: index };
    if (gain / slope < limits.gain)
      limits = { ...limits, gain: gain / slope, gainTrack: index };
    if (braking / slope < limits.braking)
      limits = { ...limits, braking: braking / slope, brakingTrack: index };
    if (jerk / slope < limits.jerk)
      limits = { ...limits, jerk: jerk / slope, jerkTrack: index };
  });
  return limits;
}
