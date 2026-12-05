import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypePony } from "../../animals/AutoMovieArchetypePony";
import { EQUINE_SEGMENTS_BREEDS } from "../equine-body-placement/EQUINE_SEGMENTS_BREEDS";
import { lengthsEquineSegments } from "../equine-body-placement/lengthsEquineSegments";

import { PONY_RECIPE_ARCHETYPE } from "./PONY_RECIPE_ARCHETYPE";
import { PONY_RECIPE_BANDS } from "./PONY_RECIPE_BANDS";

/**
 * A pony breed's profile: its name, bands, read figures and body, the horse's
 * with its own bone fractions.
 *
 * @param breed The breed.
 * @param figures The breed's read figures (`MEASURES`).
 */
export function profilePonyRecipe(
  breed: AutoMovieArchetypePony.Breed,
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>
  >,
): AutoMovieArchetypeEquine.IProfile {
  return {
    archetype: PONY_RECIPE_ARCHETYPE,
    names: {
      saddle: "saddle pony",
      harness: "driving pony",
      both: "postilion pony",
      pack: "pack pony",
    },
    bands: PONY_RECIPE_BANDS,
    figures,
    girth: (): number => figures.girth!,
    table: AutoMovieArchetypeHorse.PROFILE.table,
    body: {
      ...AutoMovieArchetypeHorse.BODY,
      lengths: lengthsEquineSegments(EQUINE_SEGMENTS_BREEDS[breed]),
    },
  };
}
