import type { IAutoMovieModelDeclaration, IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

const RADIUS = {
  operator: "*", left: 0.5, right: { dimension: "wheelDiameter" },
} as const;
/**
 * The car's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the car's entity): Ackermann steering
 * through the steering wheel `wheel` at the car's steering ratio, its lock half
 * the lock-to-lock turn, the root centred between the axles, the track between
 * the compiled front steering pivots, and the four road wheels rolling on their
 * spins, the front pair steered by their coupling to `wheel`.
 */
export const CAR_VEHICLE: IAutoMovieModelDeclaration.INode<IAutoMovieModelVehicle.IAckermann<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
>, AutoMovieArchetypeCar.Dimension> = {
  type: "ackermann",
  wheelbase: { operator: "*", left: 1, right: { dimension: "wheelbase" } },
  track: { along: "x", from: "frontRightWheel", to: "frontLeftWheel" },
  rear: { operator: "*", left: 0.5, right: { dimension: "wheelbase" } },
  column: "wheel",
  ratio: { operator: "*", left: 1, right: { dimension: "steeringRatio" } },
  lock: { operator: "*", left: 180, right: { dimension: "lockTurns" } },
  wheels: [
    { spin: "frontLeftSpin", steer: "frontLeftWheel", radius: RADIUS },
    { spin: "frontRightSpin", steer: "frontRightWheel", radius: RADIUS },
    { spin: "rearLeftSpin", radius: RADIUS },
    { spin: "rearRightSpin", radius: RADIUS },
  ],
};
