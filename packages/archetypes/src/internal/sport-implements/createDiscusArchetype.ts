import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { DISCUS_BANDS } from "./DISCUS_BANDS";
import { DISCUS_UNITS } from "./DISCUS_UNITS";
import { declareDiscus } from "./declareDiscus";

/** Draw and compile a competition discus, the men's or the women's. */
export function createDiscusArchetype(
  params: AutoMovieArchetypeDiscus.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDiscus.Affordance,
  AutoMovieArchetypeDiscus.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeDiscus.Dimension,
    { kind: AutoMovieArchetypeDiscus.Kind }
  >({
    family: "discus",
    units: DISCUS_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          men: { bands: DISCUS_BANDS.men },
          women: { bands: DISCUS_BANDS.women },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareDiscus(dimensions.value, params.id));
}
