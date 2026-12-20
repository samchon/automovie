import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { GRASS_BANDS } from "./GRASS_BANDS";
import { GRASS_UNITS } from "./GRASS_UNITS";
import { declareGrass } from "./declareGrass";

/** Declare a little bluestem clump. */
export function createGrass(
  params: AutoMovieArchetypeGrass.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGrass.Affordance,
  AutoMovieArchetypeGrass.Dimension
> {
  return declareGrass(
    {
      family: "grass",
      units: GRASS_UNITS,
      seed,
      fixed: params,
      bands: GRASS_BANDS,
    },
    params.location,
    params.id,
  );
}
