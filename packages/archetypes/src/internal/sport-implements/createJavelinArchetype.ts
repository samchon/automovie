import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { JAVELIN_BANDS } from "./JAVELIN_BANDS";
import { JAVELIN_UNITS } from "./JAVELIN_UNITS";
import { declareJavelin } from "./declareJavelin";

/** Draw and compile a competition javelin, the men's or the women's. */
export function createJavelinArchetype(
  params: AutoMovieArchetypeJavelin.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeJavelin.Affordance,
  AutoMovieArchetypeJavelin.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeJavelin.Dimension,
    { kind: AutoMovieArchetypeJavelin.Kind }
  >({
    family: "javelin",
    units: JAVELIN_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          men: { bands: JAVELIN_BANDS.men },
          women: { bands: JAVELIN_BANDS.women },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareJavelin(dimensions.value, params.id),
  );
}
