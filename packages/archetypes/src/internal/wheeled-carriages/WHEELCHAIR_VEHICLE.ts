import type { IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";

type Measure = IAutoMovieModelVehicle.IMeasure<
  AutoMovieArchetypeWheelchair.Affordance,
  AutoMovieArchetypeWheelchair.Dimension
>;

/** Half the drawn wheel's diameter. */
const RADIUS: Measure = {
  law: { terms: [{ factor: 0.5, powers: { wheelDiameter: 1 } }] },
};

/**
 * The chair's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the chair's entity): a differential
 * vehicle, its root on the rear axle's line, its two rear wheels rolling their
 * own paths about the axle's turn centre on their spins.
 */
export const WHEELCHAIR_VEHICLE: IAutoMovieModelVehicle.IDifferential<
  AutoMovieArchetypeWheelchair.Affordance,
  AutoMovieArchetypeWheelchair.Dimension
> = {
  type: "differential",
  rear: { along: "z", from: "leftSpin" },
  wheels: [
    { spin: "leftSpin", radius: RADIUS },
    { spin: "rightSpin", radius: RADIUS },
  ],
};
