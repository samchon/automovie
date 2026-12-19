import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";
import type { IRockChoices } from "./IRockChoices";
import { ROCK_BANDS } from "./ROCK_BANDS";
import { ROCK_UNITS } from "./ROCK_UNITS";
import { declareRock } from "./declareRock";

/** Draw and compile a loose stone. */
export function createRockArchetype(
  params: AutoMovieArchetypeRock.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRock.Affordance,
  AutoMovieArchetypeRock.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRock.Dimension,
    IRockChoices
  >({
    family: "rock",
    units: ROCK_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          cobble: { bands: ROCK_BANDS.cobble },
          boulder: { bands: ROCK_BANDS.boulder },
        },
      },
      form: {
        value: params.form ?? "irregular",
        options: { ball: {}, irregular: {} },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRock(dimensions.value, params.id, seed ?? 0),
  );
}
