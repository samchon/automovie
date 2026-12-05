import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";
import { driveAckermann } from "../driveAckermann";
import { driveDifferential } from "../driveDifferential";
import { driveHull } from "../driveHull";
import { driveTracked } from "../driveTracked";
import { driveTwoWheel } from "../driveTwoWheel";
import { admitVehicleLinks } from "../vehicleAdmission";
import { type IVehicleRide, readVehicleRideRate } from "../vehicleRide";
import { vehicleRoles } from "../vehicleRoles";

/**
 * Admit a ride's links and prepare its variant.
 */
function prepare<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const linked: IAutoMovieMotionVehicleDriveFailure | null =
    admitVehicleLinks(props.entity, vehicleRoles(props.vehicle));
  if (linked !== null) return linked;
  switch (props.vehicle.type) {
    case "ackermann":
      return driveAckermann(props, props.vehicle);
    case "differential":
      return driveDifferential(props, props.vehicle);
    case "two-wheel":
      return driveTwoWheel(props, props.vehicle);
    case "tracked":
      return driveTracked(props, props.vehicle);
    case "hull":
      return driveHull(props, props.vehicle);
  }
}

/**
 * Plan a vehicle along a trajectory.
 *
 * Accelerator and brake demand use SAE J1263's coast-down model.
 *
 * @see https://cyclingweekly.com/fitness/training/bike-handling-techniques-improve-cornering-148960 for pedal position through a turn.
 * @see https://rowingcanada.org/uploads/2020/11/Canadian-Rowing-Model-Technique_FINAL.pdf for holding blade depth through extraction.
 */
export function drive<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  const ride: IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure =
    prepare(props);
  if ("success" in ride) return ride;
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
    ...trajectory.instants.map(
      (
        instant: IAutoMovieMotionTrajectory.IPlanInstant,
      ): IAutoMovieMotionEntityPlan.IInstant => ({
        name: instant.label,
        time: instant.time,
      }),
    ),
    ...ride.instants,
  ].sort(
    (
      a: IAutoMovieMotionEntityPlan.IInstant,
      b: IAutoMovieMotionEntityPlan.IInstant,
    ): number => a.time - b.time,
  );
  return {
    success: true,
    plan: {
      entity: props.entity,
      start: trajectory.knots[0]!,
      end: ride.settles ? trajectory.knots.at(-1)! : Infinity,
      pose: (t: number): IAutoMovieMotionPose<Link> =>
        ride.pose(trajectory.at(t), t),
      rate: ride.analytic
        ? (t: number): IAutoMovieMotionFrameSample | null =>
            readVehicleRideRate(trajectory.at(t))
        : (): null => null,
      cycles: ride.cycles,
      instants,
    },
  };
}
