import type { IAutoMovieVehicleTwoWheel } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { MOTORCYCLE_LEAN } from "./MOTORCYCLE_LEAN";

/**
 * The machine's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the machine's entity): a single-track
 * vehicle leaning into its turns up to `MOTORCYCLE_LEAN`, its root centred
 * between the axles. Its wheels and its fork are drawn, not articulated, so the
 * sheet names none and states no caster.
 *
 * @param machine The motorcycle or scooter.
 * @returns The machine's vehicle sheet.
 */
export function vehicleMotorcycleArchetype(
  machine: AutoMovieArchetype<AutoMovieArchetypeMotorcycle.Affordance, AutoMovieArchetypeMotorcycle.Dimension>,
): IAutoMovieVehicleTwoWheel<AutoMovieArchetypeMotorcycle.Affordance> {
  const d: Readonly<Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, number>>> = machine.dimensions;
  return {
    type: "two-wheel",
    wheelbase: d.wheelbase!,
    rear: 0.5 * d.wheelbase!,
    lean: MOTORCYCLE_LEAN,
    wheels: [],
  };
}
