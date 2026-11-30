import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { vehicleAdmission } from "./vehicleAdmission";
import { vehicleRide } from "./vehicleRide";
import { vehicleWheels } from "./vehicleWheels";

/*
 * A wheelchair or a pram on a course: its root on the path and its wheels
 * rolling their own paths about the driven axle's turn centre.
 */
export function driveDifferential<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicle.IDifferential<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDrive.IFailure {
  const refused: IAutoMovieMotionVehicleDrive.IFailure | null =
    vehicleAdmission.radius(vehicle.rear, props.course);
  if (refused !== null) return refused;
  const wheels: vehicleWheels.IPrepared<Link> = vehicleWheels.prepare(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    props.course,
  );
  return {
    root: (state: IAutoMovieMotionCourse.IState): IAutoMovieRigidTransform =>
      vehicleRide.rigid(state.placement),
    travels: (
      _state: IAutoMovieMotionCourse.IState,
      seconds: number,
    ): Partial<Record<Link, number>> => wheels.spins(seconds),
    cycles: wheels.cycles,
    instants: [],
    analytic: true,
    settles: true,
  };
}
