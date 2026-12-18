import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * The share of a swing's time at each end during which the foot rises from,
 * or settles onto, its support without travelling: the minimum-jerk rise
 * reaches the bearing height at this share of its half
 * (`prepareHumanFootSwingTiming`). None when the swing rests nowhere or never
 * clears the bearing height.
 *
 * @param clearance The sole's greatest rise, metres.
 * @param bearing The rise at which travel begins, metres; none at zero.
 * @returns The share of the swing's time, 0 to 1/2.
 */
export function humanFootSwingRest(clearance: number, bearing: number): number {
  return bearing > 0 && bearing < clearance
    ? AutoMovieCoreMotionSampling.prepareMinimumJerkTime()(bearing / clearance) / 2
    : 0;
}
