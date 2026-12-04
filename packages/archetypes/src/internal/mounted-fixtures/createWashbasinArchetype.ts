import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../../architecture/constants/SANITARY_BANDS";

import { installed, sanitary } from "./FixtureDraw";

import { washbasin } from "../plumbing-fixtures/SanitaryConstruction";

import { AutoMovieArchetypeWashbasin } from "../../architecture/AutoMovieArchetypeWashbasin";

/** A wall-backed washbasin with a rim, tap lever and spout contact. */
export function createWashbasinArchetype(
  params: AutoMovieArchetypeWashbasin.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWashbasin.Affordance,
  AutoMovieArchetypeWashbasin.Dimension
> {
  return installed<
    AutoMovieArchetypeWashbasin.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "washbasin",
    sanitary,
    SANITARY_BANDS.washbasin,
    SANITARY_BANDS,
    params,
    seed,
    washbasin,
  );
}
