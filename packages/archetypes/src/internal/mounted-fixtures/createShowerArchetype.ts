import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";

import { SANITARY_BANDS } from "../plumbing-fixtures/SANITARY_BANDS";

import { installedFixtureDraw } from "./installedFixtureDraw";
import { fixtureDrawSanitary } from "./fixtureDrawSanitary";

import { showerSanitaryConstruction } from "../plumbing-fixtures/showerSanitaryConstruction";

import type { AutoMovieArchetypeShower } from "../../architecture/AutoMovieArchetypeShower";

/**
 * A front-entry transfer shower with a threshold, floor, wall seat and opposite
 * valve.
 */
export function createShowerArchetype(
  params: AutoMovieArchetypeShower.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShower.Affordance,
  AutoMovieArchetypeShower.Dimension
> {
  return installedFixtureDraw<
    AutoMovieArchetypeShower.Affordance,
    AutoMovieArchetypeSanitary.Dimension
  >(
    "sanitary",
    "transfer shower",
    fixtureDrawSanitary,
    SANITARY_BANDS.shower,
    SANITARY_BANDS,
    params,
    seed,
    showerSanitaryConstruction,
  );
}
