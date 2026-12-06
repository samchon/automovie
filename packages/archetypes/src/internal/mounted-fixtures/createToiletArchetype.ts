import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../plumbing-fixtures/SANITARY_BANDS";

import { installedFixtureDraw } from "./installedFixtureDraw";
import { fixtureDrawSanitary } from "./fixtureDrawSanitary";

import { toiletSanitaryConstruction } from "../plumbing-fixtures/toiletSanitaryConstruction";

import type { AutoMovieArchetypeToilet } from "../../architecture/AutoMovieArchetypeToilet";

/** A wall-backed toilet with a forward-facing seat and a lowering lid. */
export function createToiletArchetype(
  params: AutoMovieArchetypeToilet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeToilet.Affordance,
  AutoMovieArchetypeToilet.Dimension
> {
  return installedFixtureDraw<
    AutoMovieArchetypeToilet.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "toilet",
    fixtureDrawSanitary,
    SANITARY_BANDS.toilet,
    SANITARY_BANDS,
    params,
    seed,
    toiletSanitaryConstruction,
  );
}
