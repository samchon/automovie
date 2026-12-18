import type { IAutoMovieVehicleHull } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { DOUBLE_SCULL_BLADE_LENGTH } from "./DOUBLE_SCULL_BLADE_LENGTH";
import { readHullOar } from "./readHullOar";

/** The shell's waterline and its two scullers' slides and oars. */
export function vehicleDoubleScullArchetype(
  hull: AutoMovieArchetype<
    AutoMovieArchetypeDoubleScull.Affordance,
    AutoMovieArchetypeDoubleScull.Dimension
  >,
): IAutoMovieVehicleHull<AutoMovieArchetypeDoubleScull.Affordance> {
  const half: number = 0.5 * hull.dimensions.length!;
  const beam: number = 0.5 * hull.dimensions.beam!;
  const aft: number = -half;
  const starboard: number = -beam;
  return {
    type: "hull",
    samples: [
      { x: 0, y: 0, z: half },
      { x: 0, y: 0, z: aft },
      { x: beam, y: 0, z: 0 },
      { x: starboard, y: 0, z: 0 },
    ],
    rowers: (["bow", "stroke"] as const).map((station) => ({
      slide: `${station}Slide` as const,
      oars: (["Left", "Right"] as const).map((side) =>
        readHullOar<AutoMovieArchetypeDoubleScull.Affordance>(hull, {
          sweep: `${station}${side}Sweep`,
          dip: `${station}${side}Dip`,
          feather: `${station}${side}Feather`,
          handle: `${station}${side}Handle`,
          tip: `${station}${side}BladeTip`,
          blade: DOUBLE_SCULL_BLADE_LENGTH,
        }),
      ),
    })),
  };
}
