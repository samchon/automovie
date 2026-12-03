import type {
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieVehicleDifferential,
} from "@automovie/interface";

import { vehicleAdmission } from "./vehicleAdmission";
import { vehicleRide } from "./vehicleRide";
import { vehicleWheels } from "./vehicleWheels";

/*
 * A wheelchair or a pram on a trajectory: its root on the path and its wheels
 * rolling their own paths about the driven axle's turn centre.
 */
export function driveDifferential<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleDifferential<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const refused: IAutoMovieMotionVehicleDriveFailure | null =
    vehicleAdmission.radius(vehicle.rear, props.trajectory);
  if (refused !== null) return refused;
  const wheels: vehicleWheels.IPrepared<Link> = vehicleWheels.prepare(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    props.trajectory,
  );
  return {
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link> => {
      // The pose's travels are keyed by link, as its contract states them.
      const travels: Partial<Record<Link, number>> = {};
      for (const spin of wheels.spins(wheels.sample(t, state)))
        travels[spin.link] = spin.degrees;
      return {
        root: {
          position: state.placement.translation,
          rotation: state.placement.rotation,
        },
        links: {},
        travels,
      };
    },
    cycles: wheels.cycles,
    instants: [],
    analytic: true,
    settles: true,
  };
}
