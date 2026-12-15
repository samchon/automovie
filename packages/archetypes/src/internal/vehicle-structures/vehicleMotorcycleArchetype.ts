import type { IAutoMovieVehicleTwoWheel } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMotorcycle } from "../../vehicles/land/AutoMovieArchetypeMotorcycle";
import { MOTORCYCLE_FORK } from "./MOTORCYCLE_FORK";
import { MOTORCYCLE_LEAN } from "./MOTORCYCLE_LEAN";

/**
 * The machine's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the machine's entity): a single-track
 * vehicle leaning into its turns up to `MOTORCYCLE_LEAN`, its root centred
 * between the axles. Its wheels are drawn, not articulated, so the sheet names
 * none, and its caster is the drawn fork's rake from vertical.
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
    rear: d.wheelbase! / 2,
    caster:
      Math.atan2(
        MOTORCYCLE_FORK.back,
        d.seatHeight! + MOTORCYCLE_FORK.rise - d.frontWheelDiameter! / 2,
      ) / AutoMovieArchetypeUnits.DEGREE,
    lean: MOTORCYCLE_LEAN,
    wheels: [],
  };
}
