import type { IPreparedVehicleRollDistance } from "./IPreparedVehicleRollDistance";
import type { IPreparedVehicleRollGrid } from "./IPreparedVehicleRollGrid";

/** A wheel or belt rolling without slip on a straight covers the chassis path. */
export function prepareStraightDistance(
  { start, end, trajectory }: IPreparedVehicleRollGrid,
): IPreparedVehicleRollDistance {
  return {
    at: (t: number): number => trajectory.at(Math.min(end, Math.max(start, t))).distance,
    rate: (t: number): number => t < start || t >= end ? 0 : trajectory.at(t).speed,
    // A spin clock never reaches a turn past the end of the ride.
    when: (length: number): number =>
      length <= 0 ? start : length > trajectory.length ? Infinity : trajectory.when(length),
  };
}
