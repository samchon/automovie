import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import type { ITentChoices } from "./ITentChoices";
import { TENT_BANDS } from "./TENT_BANDS";
import { TENT_UNITS } from "./TENT_UNITS";
import { declareTent } from "./declareTent";

/** Draw and compile UNHCR's relief family tent. */
export function createTentArchetype(
  params: AutoMovieArchetypeTent.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTent.Affordance,
  AutoMovieArchetypeTent.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeTent.Dimension,
    ITentChoices
  >({
    family: "tent",
    units: TENT_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: { reliefFamily: { bands: TENT_BANDS.reliefFamily } },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareTent(dimensions.value, params.id));
}
