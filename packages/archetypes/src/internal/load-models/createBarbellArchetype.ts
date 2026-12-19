import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { BARBELL_BANDS } from "./BARBELL_BANDS";
import { BARBELL_UNITS } from "./BARBELL_UNITS";
import { declareBarbell } from "./declareBarbell";

/** Draw and compile a weightlifting barbell. */
export function createBarbellArchetype(
  params: AutoMovieArchetypeBarbell.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBarbell.Dimension,
    { kind: AutoMovieArchetypeBarbell.Kind }
  >({
    family: "barbell",
    units: BARBELL_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          mens: { bands: BARBELL_BANDS.mens },
          womens: { bands: BARBELL_BANDS.womens },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBarbell(dimensions.value, params.id),
  );
}
