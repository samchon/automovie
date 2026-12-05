import { AutoMovieEngineGravity, AutoMovieEngineMotionVehicle } from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";
import { RADIANS } from "./RADIANS";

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
): IAutoMovieMotionVehicleDriveFailure | null {
  const tangent: number = Math.tan(ideal(vehicle) * RADIANS);
  const g: number = AutoMovieEngineGravity.STANDARD;
  const lean: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareLean> =
    AutoMovieEngineMotionVehicle.prepareLean(vehicle.tyre);
  for (const bend of trajectory.bends) {
    const leaned: number = Math.abs(
      lean({ speed: bend.speed, curvature: 1 / bend.radius }),
    );
    if (leaned <= vehicle.lean) continue;
    // At the cruising speed the bend is what an author widens; at a mark or
    // a timed sample, the speed is what they lower.
    if (bend.speedField === "trajectory.cruise")
      return {
        success: false,
        axis: bend.radiusField,
        value: bend.radius,
        feasible: {
          type: "range",
          minimum: (bend.speed * bend.speed) / (g * tangent),
          maximum: null,
          unit: "m",
        },
        reason: `a ${bend.radius} m bend at ${bend.speed} m/s leans the vehicle ${leaned} degrees, past its ${vehicle.lean}`,
        fix: "widen the bend or lower the cruising speed",
      };
    return {
      success: false,
      axis: bend.speedField,
      value: bend.speed,
      feasible: {
        type: "range",
        minimum: 0,
        maximum: Math.sqrt(g * tangent * bend.radius),
        unit: "m/s",
      },
      reason: `a ${bend.radius} m bend at ${bend.speed} m/s at ${bend.time} s leans the vehicle ${leaned} degrees, past its ${vehicle.lean}`,
      fix: "lower the speed there or widen the bend",
    };
  }
  return null;
}

/**
 * The ideal (knife-edge) lean whose crown-corrected lean is the vehicle's
 * limit, degrees: the limit itself without a tyre.
 */
function ideal(vehicle: IAutoMovieVehicleTwoWheel): number {
  const tyre: IAutoMovieVehicleTwoWheel["tyre"] = vehicle.tyre;
  if (tyre === undefined) return vehicle.lean;
  const ratio: number = tyre.crown / (tyre.height - tyre.crown);
  let low: number = 0;
  let high: number = vehicle.lean * RADIANS;
  const goal: number = high;
  for (let step: number = 0; step < 1100; ++step) {
    const middle: number = low + (high - low) / 2;
    if (middle === low || middle === high) break;
    if (middle + Math.asin(ratio * Math.sin(middle)) < goal) low = middle;
    else high = middle;
  }
  return low / RADIANS;
}
