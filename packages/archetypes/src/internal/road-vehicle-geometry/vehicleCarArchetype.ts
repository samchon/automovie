import type { IAutoMovieVehicleAckermann } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/**
 * The car's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the car's entity): Ackermann steering
 * through the steering wheel `wheel` at the car's steering ratio, its lock half
 * the lock-to-lock turn, the root centred between the axles, and the four road
 * wheels rolling on their spins, the front pair steered by their coupling to
 * `wheel`.
 */
export function vehicleCarArchetype(
  car: AutoMovieArchetype<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>,
): IAutoMovieVehicleAckermann<AutoMovieArchetypeCar.Affordance> {
  const radius: number = 0.5 * car.dimensions.wheelDiameter!;
  return {
    type: "ackermann",
    wheelbase: car.dimensions.wheelbase!,
    // Between the compiled front steering pivots, the left one on `+X`.
    track:
      car.affordance("frontLeftWheel").frame.translation.x -
      car.affordance("frontRightWheel").frame.translation.x,
    rear: 0.5 * car.dimensions.wheelbase!,
    column: "wheel",
    ratio: car.dimensions.steeringRatio!,
    lock: 180 * car.dimensions.lockTurns!,
    wheels: [
      { spin: "frontLeftSpin", steer: "frontLeftWheel", radius },
      { spin: "frontRightSpin", steer: "frontRightWheel", radius },
      { spin: "rearLeftSpin", radius },
      { spin: "rearRightSpin", radius },
    ],
  };
}
