import type { IAutoMovieVehicleAckermann } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";

/**
 * The car's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the car's entity): Ackermann steering
 * through the steering wheel `wheel` at the car's steering ratio, its lock half
 * the lock-to-lock turn, the root centred between the axles, and the four road
 * wheels rolling on their spins, the front pair steered by their coupling to
 * `wheel` (`ackermann`).
 */
export function vehicleCarArchetype(
  car: AutoMovieArchetype<AutoMovieArchetypeCar.Affordance, AutoMovieArchetypeCar.Dimension>,
): IAutoMovieVehicleAckermann<AutoMovieArchetypeCar.Affordance> {
  const radius: number = car.dimensions.wheelDiameter! / 2;
  return {
    type: "ackermann",
    wheelbase: car.dimensions.wheelbase!,
    track: Math.abs(
      car.affordance("frontLeftWheel").frame.translation.x -
        car.affordance("frontRightWheel").frame.translation.x,
    ),
    rear: car.dimensions.wheelbase! / 2,
    column: "wheel",
    ratio: car.dimensions.steeringRatio!,
    lock: car.dimensions.lockTurns! * 180,
    wheels: [
      { spin: "frontLeftSpin", steer: "frontLeftWheel", radius },
      { spin: "frontRightSpin", steer: "frontRightWheel", radius },
      { spin: "rearLeftSpin", radius },
      { spin: "rearRightSpin", radius },
    ],
  };
}
