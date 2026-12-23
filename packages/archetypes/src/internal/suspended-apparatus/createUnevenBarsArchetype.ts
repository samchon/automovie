import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeUnevenBars } from "../../models/gym/AutoMovieArchetypeUnevenBars";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { UNEVEN_BARS_REFERENCE } from "./UNEVEN_BARS_REFERENCE";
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
  const { bands, limits } = statedOrPublished<AutoMovieArchetypeUnevenBars.Dimension>(
    UNEVEN_BARS_BANDS, UNEVEN_BARS_UNITS, fixed,
  );
  return declareUnevenBars(withReference<AutoMovieArchetypeUnevenBars.Dimension>({
    family: "unevenBars",
    units: UNEVEN_BARS_UNITS,
    seed,
    fixed,
    limits: {
      ...limits,
      mass: authoredLimit("kg", "Weighed installed apparatus."),
    },
    bands,
    // @todo Waits for geometry's relation between parts: a post stands wholly on its
    // foot and under its rail. It replaces these inequalities.
    constraints: [
      { terms: { post: 1, footWidth: -1 }, maximum: 0, reason: "A post stands wholly on its foot." },
      { terms: { between: 1, length: -1 }, maximum: 0, reason: "The posts stand under the rail." },
    ],
  }, UNEVEN_BARS_REFERENCE), { location, id });
}
