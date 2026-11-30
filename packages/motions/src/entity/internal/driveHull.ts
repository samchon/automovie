import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { vehicleOars } from "./vehicleOars";
import { vehicleRide } from "./vehicleRide";

/*
 * A boat on a course: floated on its surface by its bottom points, its oars
 * swept through the stroke.
 */
export function driveHull<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicle.IHull<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDrive.IFailure {
  const course: IAutoMovieMotionCourse.IPlan = props.course;
  const fit:
    | vehicleRide.IFitted
    | IAutoMovieMotionVehicleDrive.IFailure
    | null =
    props.surface === undefined
      ? null
      : vehicleRide.fitted(props.surface, course, vehicle.samples);
  if (fit !== null && "success" in fit) return fit;
  const oars: vehicleOars.IPrepared<Link> | null =
    vehicle.oars === undefined
      ? null
      : vehicleOars.prepare(vehicle.oars, course);
  return {
    root: (
      state: IAutoMovieMotionCourse.IState,
      seconds: number,
    ): IAutoMovieRigidTransform =>
      vehicleRide.rigid(
        fit === null ? state.placement : fit.at(state, seconds).placement,
      ),
    travels: (
      state: IAutoMovieMotionCourse.IState,
    ): Partial<Record<Link, number>> =>
      oars === null ? {} : oars.travels(state),
    cycles: oars === null ? [] : [oars.cycle],
    instants: oars === null ? [] : oars.instants,
    analytic: fit === null,
    settles: true,
  };
}
