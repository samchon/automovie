import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";

/**
 * The vehicle laws' refusal of a car.
 *
 * @param vehicle The car's subject id.
 * @param reason Why.
 * @returns The refusal.
 */
export function refuseVehicleFrontContact(
  vehicle: string,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "vehicle",
    value: vehicle,
    reason,
    fix: "drive the car's trajectory through the pedestrian within the horizon, and brake it after the hit",
  });
}
