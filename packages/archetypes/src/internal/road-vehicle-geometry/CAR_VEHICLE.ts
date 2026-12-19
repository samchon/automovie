import type { IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

type Measure = IAutoMovieModelVehicle.IMeasure<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
>;

/** Half the drawn wheel's diameter. */
const RADIUS: Measure = {
  law: { terms: [{ factor: 0.5, powers: { wheelDiameter: 1 } }] },
};

/**
 * The car's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the car's entity): Ackermann steering
 * through the steering wheel `wheel` at the car's steering ratio, its lock half
 * the lock-to-lock turn, the root centred between the axles, the track between
 * the compiled front steering pivots, and the four road wheels rolling on their
 * spins, the front pair steered by their coupling to `wheel`.
 */
export const CAR_VEHICLE: IAutoMovieModelVehicle.IAckermann<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
> = {
  type: "ackermann",
  wheelbase: { law: { terms: [{ factor: 1, powers: { wheelbase: 1 } }] } },
  track: { along: "x", from: "frontRightWheel", to: "frontLeftWheel" },
  rear: { law: { terms: [{ factor: 0.5, powers: { wheelbase: 1 } }] } },
  column: "wheel",
  ratio: { law: { terms: [{ factor: 1, powers: { steeringRatio: 1 } }] } },
  lock: { law: { terms: [{ factor: 180, powers: { lockTurns: 1 } }] } },
  wheels: [
    { spin: "frontLeftSpin", steer: "frontLeftWheel", radius: RADIUS },
    { spin: "frontRightSpin", steer: "frontRightWheel", radius: RADIUS },
    { spin: "rearLeftSpin", radius: RADIUS },
    { spin: "rearRightSpin", radius: RADIUS },
  ],
};
