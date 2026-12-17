import {
  AutoMovieCoreGravity,
  AutoMovieCoreMotionVehicle,
} from "@automovie/core";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import { RADIANS } from "../../angle-units/RADIANS";
import type { VehicleDriveRefusal } from "../VehicleDriveRefusal";
import { refuseVehicleDriveError } from "../refuseVehicleDriveError";
import { ideal } from "./admitVehicleLean-operations/ideal";

/**
 * A bend whose steady lean at the fastest it is taken exceeds a
 * single-track vehicle's limit. The feasible radius or speed is the one at
 * which the lean reaches the limit: for a knife-edge tyre `v² / (g tan φ)`;
 * with a tyre's crown the ideal lean `φ₀` that the crown correction brings
 * to the limit is found first by bisection, its function being increasing.
 */
export function admitVehicleLean(
  vehicle: IAutoMovieVehicleTwoWheel,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): VehicleDriveRefusal | null {
  const tangent: number = Math.tan(ideal(vehicle) * RADIANS);
  const g: number = AutoMovieCoreGravity.STANDARD;
  const lean: ReturnType<typeof AutoMovieCoreMotionVehicle.prepareLean> =
    AutoMovieCoreMotionVehicle.prepareLean(vehicle.tyre);
  for (const bend of trajectory.bends) {
    const leaned: number = Math.abs(
      lean({ speed: bend.speed, curvature: 1 / bend.radius }),
    );
    if (leaned <= vehicle.lean) continue;
    // At the cruising speed the bend is what an author widens; at a mark or
    // a timed sample, the speed is what they lower.
    if (bend.speedField === "trajectory.cruise")
      return refuseVehicleDriveError({
        axis: bend.radiusField,
        value: bend.radius,
        feasible: {
          kind: "range",
          minimum: (bend.speed * bend.speed) / (g * tangent),
          maximum: null,
          unit: "m",
        },
        reason: `a ${bend.radius} m bend at ${bend.speed} m/s leans the vehicle ${leaned} degrees, past its ${vehicle.lean}`,
        fix: "widen the bend or lower the cruising speed",
      });
    return refuseVehicleDriveError({
      axis: bend.speedField,
      value: bend.speed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: Math.sqrt(g * tangent * bend.radius),
        unit: "m/s",
      },
      reason: `a ${bend.radius} m bend at ${bend.speed} m/s at ${bend.time} s leans the vehicle ${leaned} degrees, past its ${vehicle.lean}`,
      fix: "lower the speed there or widen the bend",
    });
  }
  return null;
}
