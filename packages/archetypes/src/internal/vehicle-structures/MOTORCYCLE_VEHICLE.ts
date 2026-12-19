import type { IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { MOTORCYCLE_LEAN } from "./MOTORCYCLE_LEAN";

/**
 * The machine's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the machine's entity): a single-track
 * vehicle leaning into its turns up to `MOTORCYCLE_LEAN`, its root centred
 * between the axles. Its wheels and its fork are drawn, not articulated, so the
 * sheet names none and states no caster.
 */
export const MOTORCYCLE_VEHICLE: IAutoMovieModelVehicle.ITwoWheel<
  AutoMovieArchetypeMotorcycle.Affordance,
  AutoMovieArchetypeMotorcycle.Dimension
> = {
  type: "two-wheel",
  wheelbase: { law: { terms: [{ factor: 1, powers: { wheelbase: 1 } }] } },
  rear: { law: { terms: [{ factor: 0.5, powers: { wheelbase: 1 } }] } },
  lean: MOTORCYCLE_LEAN,
  wheels: [],
};
