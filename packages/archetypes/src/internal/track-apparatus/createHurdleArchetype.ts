import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { declareHurdle } from "./declareHurdle";

/** Declare a track hurdle. */
export function createHurdleArchetype(
  params: AutoMovieArchetypeHurdle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHurdle.Affordance,
  AutoMovieArchetypeHurdle.Dimension
> {
  return declareHurdle({
    family: "hurdle",
    units: AutoMovieArchetypeHurdle.UNITS,
    seed,
    fixed: params,
    limits: {
      mass: { unit: "kg", required: true, minimum: 10, maximum: null, source: "World Athletics TR22 hurdle minimum mass" },
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          men110: { bands: AutoMovieArchetypeHurdle.BANDS.men110 },
          women100: { bands: AutoMovieArchetypeHurdle.BANDS.women100 },
          men400: { bands: AutoMovieArchetypeHurdle.BANDS.men400 },
          women400: { bands: AutoMovieArchetypeHurdle.BANDS.women400 },
        },
      },
    },
  }, params);
}
