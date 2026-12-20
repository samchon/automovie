import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { UNEVEN_BARS_BANDS } from "./UNEVEN_BARS_BANDS";
import { UNEVEN_BARS_UNITS } from "./UNEVEN_BARS_UNITS";
import { declareUnevenBars } from "./declareUnevenBars";

/** Declare competition uneven bars at the chosen inner diagonal. */
export function createUnevenBarsArchetype(
  params: AutoMovieArchetypeUnevenBars.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeUnevenBars.Affordance,
  AutoMovieArchetypeUnevenBars.Dimension
> {
  const { location, id, ...fixed } = params;
  return declareUnevenBars({
    family: "unevenBars",
    units: UNEVEN_BARS_UNITS,
    seed,
    fixed,
    limits: {
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Weighed installed apparatus." },
    },
    bands: UNEVEN_BARS_BANDS,
  }, { location, id });
}
