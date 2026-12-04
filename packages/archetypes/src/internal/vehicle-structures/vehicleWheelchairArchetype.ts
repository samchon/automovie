import type { IAutoMovieVehicleDifferential } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeWheelchair } from "../../vehicles/AutoMovieArchetypeWheelchair";

export function vehicleWheelchairArchetype(
  chair: AutoMovieArchetype<AutoMovieArchetypeWheelchair.Affordance, AutoMovieArchetypeWheelchair.Dimension>,
): IAutoMovieVehicleDifferential<AutoMovieArchetypeWheelchair.Affordance> {
  const radius: number = chair.dimensions.wheelDiameter! / 2;
  return {
    type: "differential",
    rear: 0 - chair.affordance("leftSpin").frame.translation.z,
    wheels: [
      { spin: "leftSpin", radius },
      { spin: "rightSpin", radius },
    ],
  };
}
