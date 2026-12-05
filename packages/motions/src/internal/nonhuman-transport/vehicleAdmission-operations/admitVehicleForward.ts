import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";

/**
 * A reversed stretch under a chain drive: a bicycle freewheels backward, so
 * its crank would not turn with it. The stretch is found at each knot
 * interval's middle, where the state is smooth.
 */
export function admitVehicleForward(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): IAutoMovieMotionVehicleDriveFailure | null {
  const axis: (distance: number) => string = prepareField(trajectory);
  for (let i: number = 1; i < trajectory.knots.length; ++i) {
    const middle: number = (trajectory.knots[i - 1]! + trajectory.knots[i]!) / 2;
    const state: IAutoMovieMotionTrajectory.IState = trajectory.at(middle);
    if (state.reverse && state.speed > 0)
      return {
        success: false,
        axis: axis(state.distance),
        value: 1,
        feasible: null,
        reason:
          "a chain-driven vehicle freewheels backward, so its crank does not turn with a reversed stretch",
        fix: "ride the stretch forward, or wheel the vehicle by hand",
      };
  }
  return null;
}

/**
 * The trajectory field a distance falls on: the leg whose span holds it, or the
 * samples of a timed trajectory.
 */
function prepareField(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => string {
  if (trajectory.profile === null) return (): string => "trajectory.samples";
  const spansBy: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      trajectory.legSpans.length,
      (at: number): number => trajectory.legSpans[at]!.from,
    );
  return (distance: number): string => {
    const index: number = Math.max(0, spansBy(distance) - 1);
    return `trajectory.legs[${index}].reverse`;
  };
}
