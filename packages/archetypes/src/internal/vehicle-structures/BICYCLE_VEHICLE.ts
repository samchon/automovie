import type { IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { BICYCLE_LEAN } from "./BICYCLE_LEAN";

/**
 * The bicycle's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the bicycle's entity): a single-track
 * vehicle leaning into its turns up to `BICYCLE_LEAN`, its root at the bottom
 * bracket ahead of the rear tyre's contact by the chain stay's run, both wheels
 * rolling on their spins with the front axle's height as their radius, the
 * steering axis raked from vertical by the complement of the drawn head angle,
 * and the crank driving the rear wheel through the compact road chainset's 34
 * teeth on the cassette's 17.
 */
export const BICYCLE_VEHICLE: IAutoMovieModelVehicle.ITwoWheel<
  AutoMovieArchetypeBicycle.Affordance,
  AutoMovieArchetypeBicycle.Dimension
> = {
  type: "two-wheel",
  wheelbase: { along: "z", from: "rearSpin", to: "frontSpin" },
  rear: { along: "z", from: "rearSpin" },
  caster: {
    law: {
      terms: [{ factor: 90 }, { factor: -1, powers: { headAngle: 1 } }],
    },
  },
  lean: BICYCLE_LEAN,
  wheels: [
    { spin: "frontSpin", radius: { along: "y", to: "frontSpin" } },
    { spin: "rearSpin", radius: { along: "y", to: "frontSpin" } },
  ],
  chain: {
    crank: "crank",
    driven: "rearSpin",
    gears: [{ chainring: 34, sprocket: 17 }],
  },
};
