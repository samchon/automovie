import { AutoMovieEngineMotionVehicle } from "@automovie/engine";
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
  const lean: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareLean> =
    AutoMovieEngineMotionVehicle.prepareLean(vehicle.tyre);
  return (state: IAutoMovieMotionTrajectory.IState): number =>
    lean({
      speed: state.speed,
      curvature: state.reverse ? -state.curvature : state.curvature,
    });
}
