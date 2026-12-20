import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { SPRINGBOARD_BANDS } from "./SPRINGBOARD_BANDS";
import { SPRINGBOARD_UNITS } from "./SPRINGBOARD_UNITS";
import { declareSpringboard } from "./declareSpringboard";

/** Declare a vault's springboard. */
export function createSpringboardArchetype(
  params: AutoMovieArchetypeSpringboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpringboard.Affordance,
  AutoMovieArchetypeSpringboard.Dimension
> {
  const { location, id, ...fixed } = params;
  return declareSpringboard({
    family: "springboard",
    units: SPRINGBOARD_UNITS,
    seed,
    fixed,
    limits: {
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Weighed installed apparatus." },
    },
    bands: SPRINGBOARD_BANDS,
  }, { location, id });
}
