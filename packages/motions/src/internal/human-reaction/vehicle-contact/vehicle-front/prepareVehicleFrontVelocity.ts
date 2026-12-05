import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanPropReader, IAutoMovieVector3 } from "@automovie/interface";
import { VEHICLE_FRONT_VELOCITY_STEP } from "./VEHICLE_FRONT_VELOCITY_STEP";

/**
 * Prepare the car's velocity by a film second.
 *
 * @param reader The car.
 * @returns The reader of the velocity, world metres per second, by film
 *   seconds.
 */
export function prepareVehicleFrontVelocity(
  reader: IAutoMovieMotionHumanPropReader,
): (t: number) => IAutoMovieVector3 {
  const rate: number = 1 / (2 * VEHICLE_FRONT_VELOCITY_STEP);
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        reader.frame(t + VEHICLE_FRONT_VELOCITY_STEP).position,
        reader.frame(t - VEHICLE_FRONT_VELOCITY_STEP).position,
      ),
      rate,
    );
}
