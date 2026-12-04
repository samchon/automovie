import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../../architecture/constants/SANITARY_BANDS";

import { installed, sanitary } from "./FixtureDraw";

import { bathtub } from "../plumbing-fixtures/SanitaryConstruction";

import { AutoMovieArchetypeBathtub } from "../../architecture/AutoMovieArchetypeBathtub";

export function createBathtubArchetype(
  params: AutoMovieArchetypeBathtub.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBathtub.Affordance,
  AutoMovieArchetypeBathtub.Dimension
> {
  return installed<
    AutoMovieArchetypeBathtub.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "bath",
    sanitary,
    SANITARY_BANDS.bathtub,
    SANITARY_BANDS,
    params,
    seed,
    bathtub,
  );
}
