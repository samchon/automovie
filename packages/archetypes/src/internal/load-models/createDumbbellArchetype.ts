import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { DUMBBELL_BANDS } from "./DUMBBELL_BANDS";
import { DUMBBELL_UNITS } from "./DUMBBELL_UNITS";
import { declareDumbbell } from "./declareDumbbell";

/** Draw and compile a dumbbell. */
export function createDumbbellArchetype(
  params: AutoMovieArchetypeDumbbell.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDumbbell.Affordance,
  AutoMovieArchetypeDumbbell.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeDumbbell.Dimension,
    { kind: AutoMovieArchetypeDumbbell.Kind }
  >({
    family: "dumbbell",
    units: DUMBBELL_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: { fixed: { bands: DUMBBELL_BANDS.fixed } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareDumbbell(dimensions.value, params.id),
  );
}
