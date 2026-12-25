import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { withReference } from "../authored-measures/withReference";
import { UNEVEN_BARS_BANDS } from "./UNEVEN_BARS_BANDS";
import { UNEVEN_BARS_REFERENCE } from "./UNEVEN_BARS_REFERENCE";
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
  const { location, id, colors, ...fixed } = params;
  return declareUnevenBars(withReference<AutoMovieArchetypeUnevenBars.Dimension>({
    family: "unevenBars",
    units: UNEVEN_BARS_UNITS,
    seed,
    fixed,
    limits: {
      mass: authoredLimit("kg", "The bars have a weight."),
    },
    bands: UNEVEN_BARS_BANDS,
    // These rows let a post's flat head meet its round rail from below.
    constraints: [
      { terms: { between: 1, length: -1 }, maximum: 0, reason: "The posts stand under the rail." },
    ],
  }, UNEVEN_BARS_REFERENCE), { location, id, colors });
}
