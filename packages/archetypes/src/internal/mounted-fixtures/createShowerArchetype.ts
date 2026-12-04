import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../../architecture/constants/SANITARY_BANDS";

import { installed, sanitary } from "./FixtureDraw";

import { shower } from "../plumbing-fixtures/SanitaryConstruction";

import { AutoMovieArchetypeShower } from "../../architecture/AutoMovieArchetypeShower";

export function createShowerArchetype(
  params: AutoMovieArchetypeShower.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShower.Affordance,
  AutoMovieArchetypeShower.Dimension
> {
  return installed<
    AutoMovieArchetypeShower.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "transfer shower",
    sanitary,
    SANITARY_BANDS.shower,
    SANITARY_BANDS,
    params,
    seed,
    shower,
  );
}
