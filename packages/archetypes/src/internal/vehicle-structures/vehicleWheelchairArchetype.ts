import type { IAutoMovieVehicleDifferential } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";

/**
 * The chair's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the chair's entity): a differential
 * vehicle, its root on the rear axle's line, its two rear wheels rolling their
 * own paths about the axle's turn centre on their spins.
 */
export function vehicleWheelchairArchetype(
  chair: AutoMovieArchetype<AutoMovieArchetypeWheelchair.Affordance, AutoMovieArchetypeWheelchair.Dimension>,
): IAutoMovieVehicleDifferential<AutoMovieArchetypeWheelchair.Affordance> {
  const radius: number = 0.5 * chair.dimensions.wheelDiameter!;
  return {
    type: "differential",
    rear: -chair.affordance("leftSpin").frame.translation.z,
    wheels: [
      { spin: "leftSpin", radius },
      { spin: "rightSpin", radius },
    ],
  };
}
