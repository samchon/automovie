import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSnowboard } from "../../models/sport/equipment/AutoMovieArchetypeSnowboard";
import { declareSnowboard } from "./declareSnowboard";

/** Declare a snowboard. */
export function createSnowboardArchetype(
  params: AutoMovieArchetypeSnowboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSnowboard.Affordance,
  "mass"
> {
  return declareSnowboard({
    family: "snowboard",
    units: { mass: "kg" },
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
  }, params);
}
