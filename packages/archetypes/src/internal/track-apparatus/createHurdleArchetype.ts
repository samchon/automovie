import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeHurdle } from "../../models/sport/field/AutoMovieArchetypeHurdle";
import { declareHurdle } from "./declareHurdle";

/** Draw and compile a track hurdle. */
export function createHurdleArchetype(
  params: AutoMovieArchetypeHurdle.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHurdle.Affordance,
  AutoMovieArchetypeHurdle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeHurdle.Dimension,
    { kind: AutoMovieArchetypeHurdle.Kind }
  >({
    family: "hurdle",
    units: AutoMovieArchetypeHurdle.UNITS,
    seed,
    fixed: params,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareHurdle(dimensions.value, params.id));
}
