import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeJavelin } from "../../models/sport/equipment/AutoMovieArchetypeJavelin";
import { JAVELIN_BANDS } from "./JAVELIN_BANDS";
import { JAVELIN_UNITS } from "./JAVELIN_UNITS";
import { declareJavelin } from "./declareJavelin";

/** Declare a competition javelin, the men's or the women's. */
export function createJavelinArchetype(
  params: AutoMovieArchetypeJavelin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJavelin.Affordance,
  AutoMovieArchetypeJavelin.Dimension
> {
  return declareJavelin({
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
  }, params);
}
