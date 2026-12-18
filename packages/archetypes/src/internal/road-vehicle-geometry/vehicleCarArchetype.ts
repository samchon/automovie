import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieVehicleAckermann } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";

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
  const radius: number = sumArchetypeTerms([0.5, car.dimensions.wheelDiameter!]);
  return {
    type: "ackermann",
    wheelbase: car.dimensions.wheelbase!,
    // Between the compiled front steering pivots, the left one on `+X`.
    track: AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { left: 1 } },
          { factor: -1, powers: { right: 1 } },
        ],
      },
      {
        left: car.affordance("frontLeftWheel").frame.translation.x,
        right: car.affordance("frontRightWheel").frame.translation.x,
      },
    ),
    rear: sumArchetypeTerms([0.5, car.dimensions.wheelbase!]),
    column: "wheel",
    ratio: car.dimensions.steeringRatio!,
    lock: sumArchetypeTerms([180, car.dimensions.lockTurns!]),
    wheels: [
      { spin: "frontLeftSpin", steer: "frontLeftWheel", radius },
      { spin: "frontRightSpin", steer: "frontRightWheel", radius },
      { spin: "rearLeftSpin", radius },
      { spin: "rearRightSpin", radius },
    ],
  };
}
