import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../../architecture/constants/SANITARY_BANDS";

import { installed, sanitary } from "./FixtureDraw";

import { toilet } from "../plumbing-fixtures/SanitaryConstruction";

import { AutoMovieArchetypeToilet } from "../../architecture/AutoMovieArchetypeToilet";

export function createToiletArchetype(
  params: AutoMovieArchetypeToilet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeToilet.Affordance,
  AutoMovieArchetypeToilet.Dimension
> {
  return installed<
    AutoMovieArchetypeToilet.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "toilet",
    sanitary,
    SANITARY_BANDS.toilet,
    SANITARY_BANDS,
    params,
    seed,
    toilet,
  );
}
