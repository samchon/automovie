import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieVehicleDifferential } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeWheelchair } from "../../vehicles/land/AutoMovieArchetypeWheelchair";

/**
 * The chair's running gear as a vehicle law reads it
 * (`AutoMovieMotionVehicle.drive` over the chair's entity): a differential
 * vehicle, its root on the rear axle's line, its two rear wheels rolling their
 * own paths about the axle's turn centre on their spins.
 */
export function vehicleWheelchairArchetype(
  chair: AutoMovieArchetype<AutoMovieArchetypeWheelchair.Affordance, AutoMovieArchetypeWheelchair.Dimension>,
): IAutoMovieVehicleDifferential<AutoMovieArchetypeWheelchair.Affordance> {
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    { diameter: chair.dimensions.wheelDiameter! },
  );
  return {
    type: "differential",
    rear: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: -1, powers: { axle: 1 } }] },
      { axle: chair.affordance("leftSpin").frame.translation.z },
    ),
    wheels: [
      { spin: "leftSpin", radius },
      { spin: "rightSpin", radius },
    ],
  };
}
