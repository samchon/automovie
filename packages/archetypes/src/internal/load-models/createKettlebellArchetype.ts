import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeKettlebell } from "../../models/gym/AutoMovieArchetypeKettlebell";
import { KETTLEBELL_BANDS } from "./KETTLEBELL_BANDS";
import { KETTLEBELL_UNITS } from "./KETTLEBELL_UNITS";
import { declareKettlebell } from "./declareKettlebell";

/** Draw and compile a kettlebell. */
export function createKettlebellArchetype(
  params: AutoMovieArchetypeKettlebell.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeKettlebell.Affordance,
  AutoMovieArchetypeKettlebell.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeKettlebell.Dimension,
    { kind: AutoMovieArchetypeKettlebell.Kind }
  >({
    family: "kettlebell",
    units: KETTLEBELL_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: { competition: { bands: KETTLEBELL_BANDS.competition } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareKettlebell(dimensions.value, params.id),
  );
}
