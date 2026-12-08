import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import { RADIANS } from "../../angle-units/RADIANS";
import { prepareRoll } from "./prepareRoll";

/**
 * Prepare the tyres' contact path curvature at a trajectory state and lean.
 */
export function prepareContact<Link extends string>(
  vehicle: IAutoMovieVehicleTwoWheel<Link>,
): (state: IAutoMovieMotionTrajectory.IState, leanDegrees: number) => number {
  const height: number | undefined = vehicle.height;
  const rolled: (
    state: IAutoMovieMotionTrajectory.IState,
    sign: number,
  ) => number = prepareRoll(vehicle.tyre);
  return (
    state: IAutoMovieMotionTrajectory.IState,
    leanDegrees: number,
  ): number => {
    const sign: number = state.reverse ? -1 : 1;
    const curvature: number = sign * state.curvature;
    if (height === undefined || state.speed === 0) return curvature;
    const phi: number = leanDegrees * RADIANS;
    return (
      curvature -
      (height * rolled(state, sign)) /
        (state.speed * state.speed * Math.cos(phi))
    );
  };
}
