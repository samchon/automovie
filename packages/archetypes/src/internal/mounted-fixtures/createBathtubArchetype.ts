import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../plumbing-fixtures/SANITARY_BANDS";

import { installedFixtureDraw } from "./installedFixtureDraw";
import { fixtureDrawSanitary } from "./fixtureDrawSanitary";

import { bathtubSanitaryConstruction } from "../plumbing-fixtures/bathtubSanitaryConstruction";

import type { AutoMovieArchetypeBathtub } from "../../architecture/AutoMovieArchetypeBathtub";

/** A wall-backed bathtub with a front rim and a well floor. */
export function createBathtubArchetype(
  params: AutoMovieArchetypeBathtub.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBathtub.Affordance,
  AutoMovieArchetypeBathtub.Dimension
> {
  return installedFixtureDraw<
    AutoMovieArchetypeBathtub.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "bath",
    fixtureDrawSanitary,
    SANITARY_BANDS.bathtub,
    SANITARY_BANDS,
    params,
    seed,
    bathtubSanitaryConstruction,
  );
}
