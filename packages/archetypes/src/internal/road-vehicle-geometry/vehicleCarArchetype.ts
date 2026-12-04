import type { IAutoMovieVehicleAckermann } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";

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
