import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../plumbing-fixtures/SANITARY_BANDS";

import { installedFixtureDraw } from "./installedFixtureDraw";
import { fixtureDrawSanitary } from "./fixtureDrawSanitary";

import { washbasinSanitaryConstruction } from "../plumbing-fixtures/washbasinSanitaryConstruction";

import type { AutoMovieArchetypeWashbasin } from "../../architecture/AutoMovieArchetypeWashbasin";

/** A wall-backed washbasin with a rim, tap lever and spout contact. */
export function createWashbasinArchetype(
  params: AutoMovieArchetypeWashbasin.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWashbasin.Affordance,
  AutoMovieArchetypeWashbasin.Dimension
> {
  return installedFixtureDraw<
    AutoMovieArchetypeWashbasin.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "washbasin",
    fixtureDrawSanitary,
    SANITARY_BANDS.washbasin,
    SANITARY_BANDS,
    params,
    seed,
    washbasinSanitaryConstruction,
  );
}
