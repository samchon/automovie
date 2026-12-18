import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieSolveAirborneTakeoff,
} from "@automovie/interface";

import { AutoMovieCoreMotionAirborneTakeoff } from "../../motion/trajectory/AutoMovieCoreMotionAirborneTakeoff";
import { AutoMovieCoreMotionTrajectory } from "../../motion/trajectory/AutoMovieCoreMotionTrajectory";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";

/**
 * Prepare the measurement of whole turns over a flight.
 */
export function airborneTakeoffPrepareUnwrapped(
  frame: IAutoMovieQuaternion,
  interval: IAutoMovieMotionInterval,
): (
  orientation: IAutoMovieIntegrateAirborneRotation.IFlight["orientation"],
) => IAutoMovieSolveAirborneTakeoff.IAngles {
  const angles: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieSolveAirborneTakeoff.IAngles = AutoMovieCoreMotionAirborneTakeoff.prepareAngles(
    frame,
  );
  const step: number =
    AutoMovieCoreMotionTrajectory.integrateMotionTrajectoryStep();
  const { start, end }: IAutoMovieMotionInterval = interval;
  const count: number = Math.ceil((end - start) / step) + 1;
  return (
    orientation: IAutoMovieIntegrateAirborneRotation.IFlight["orientation"],
  ): IAutoMovieSolveAirborneTakeoff.IAngles => {
    let somersault: number = 0;
    let twist: number = 0;
    let tilt: number = 0;
    for (let k: number = 0; k < count; k++) {
      const t: number = k === count - 1 ? end : start + k * step;
      const read: IAutoMovieSolveAirborneTakeoff.IAngles = angles(
        orientation(t),
      );
      somersault = nearestCycle(read.somersault, somersault, 2 * Math.PI);
      twist = nearestCycle(read.twist, twist, 2 * Math.PI);
      tilt = read.tilt;
    }
    return { somersault, tilt, twist };
  };
}
