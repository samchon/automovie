import { AutoMovieCoreMotionVehicle } from "@automovie/core";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

/**
 * Prepare the lean the tyres take at a trajectory state, degrees.
 */
export function prepareLean<Link extends string>(
  vehicle: IAutoMovieVehicleTwoWheel<Link>,
): (state: IAutoMovieMotionTrajectory.IState) => number {
  const lean: ReturnType<typeof AutoMovieCoreMotionVehicle.prepareLean> =
    AutoMovieCoreMotionVehicle.prepareLean(vehicle.tyre);
  return (state: IAutoMovieMotionTrajectory.IState): number =>
    lean({
      speed: state.speed,
      curvature: state.reverse ? -state.curvature : state.curvature,
    });
}
