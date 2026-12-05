import { AutoMovieEngineMotionSuspension } from "@automovie/engine";
import type {
  IAutoMovieMotionSuspension,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

/**
 * Prepare the sprung body under the chassis's acceleration: along the
 * chassis's forward the speed's gain, across it the centripetal `v² κ`,
 * both flipped on a reversed stretch where the chassis faces against its
 * travel. The trajectory's knots are the acceleration's breaks, so the
 * oscillator is exact on its piecewise-smooth drive.
 */
export function prepareVehicleRideSpring(
  suspension: IAutoMovieVehicle.ISuspension,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
):
  | IAutoMovieMotionSuspension.IPrepared
  | IAutoMovieMotionVehicleDriveFailure {
  const prepared:
    | IAutoMovieMotionSuspension.ISuccess
    | IAutoMovieMotionSuspension.IFailure =
    AutoMovieEngineMotionSuspension.prepare({
      acceleration: (t: number): IAutoMovieVector3 => {
        const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
        const sign: number = state.reverse ? -1 : 1;
        return {
          x: sign * state.speed * state.speed * state.curvature,
          y: 0,
          z: sign * state.acceleration,
        };
      },
      pitch: suspension.pitch,
      roll: suspension.roll,
      heave: suspension.heave,
      start: trajectory.knots[0]!,
      end: trajectory.knots.at(-1)!,
      breaks: trajectory.knots,
    });
  if (prepared.success) return prepared.value;
  return {
    success: false,
    axis: "vehicle.suspension",
    value: 0,
    feasible: null,
    reason: prepared.reason,
    fix: "give positive frequencies and nonnegative damping ratios",
  };
}
