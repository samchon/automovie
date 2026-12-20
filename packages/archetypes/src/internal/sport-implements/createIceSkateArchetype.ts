import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";
import { declareIceSkate } from "./declareIceSkate";

/** Declare a hockey skate. */
export function createIceSkateArchetype(
  params: AutoMovieArchetypeIceSkate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeIceSkate.Affordance,
  "mass"
> {
  return declareIceSkate({
    family: "iceSkate",
    units: { mass: "kg" },
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
  }, params);
}
