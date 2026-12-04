import type {
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieTransform,
  IAutoMovieVehicleHull,
} from "@automovie/interface";

import { vehicleOars } from "./vehicleOars";
import { vehicleRide } from "./vehicleRide";

/*
 * A boat on a trajectory: floated on its surface by its bottom points, its oars
 * swept through the stroke.
 */
export function driveHull<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleHull<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const start: number = trajectory.knots[0]!;
  const end: number = trajectory.end;
  const fit: vehicleRide.Fitted | IAutoMovieMotionVehicleDriveFailure | null =
    props.surface === undefined
      ? null
      : vehicleRide.fitted(
          props.surface,
          trajectory,
          vehicle.samples,
          "placement",
        );
  if (fit !== null && "success" in fit) return fit;
  const oars: vehicleOars.IPrepared<Link> | null =
    vehicle.oars === undefined
      ? null
      : vehicleOars.prepare(vehicle.oars, trajectory);
  return {
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link> => {
      // The fitted endpoint holds with the trajectory. Invalid seconds still
      // reach the surface's own admission check.
      const placement: IAutoMovieTransform =
        fit === null
          ? state.placement
          : fit(
              state,
              Number.isFinite(t) ? Math.max(start, Math.min(t, end)) : t,
            ).placement;
      return {
        root: { position: placement.translation, rotation: placement.rotation },
        links: {},
        travels: oars === null ? {} : oars.travels(state),
      };
    },
    cycles: oars === null ? [] : [oars.cycle],
    instants: oars === null ? [] : oars.instants,
    analytic: fit === null,
    settles: true,
  };
}
