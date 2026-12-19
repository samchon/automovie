import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypePony } from "../../models/animals/equine/AutoMovieArchetypePony";
import { EQUINE_INDICES } from "../equine-body-placement/EQUINE_INDICES";
import { lengthsEquineIndices } from "../equine-body-placement/lengthsEquineIndices";
import { EQUINE_BONE_BANDS } from "./EQUINE_BONE_BANDS";
import { HORSE_BODY } from "./HORSE_BODY";
import { PONY_RECIPE_ARCHETYPE } from "./PONY_RECIPE_ARCHETYPE";
import { PONY_RECIPE_BANDS } from "./PONY_RECIPE_BANDS";

/**
 * A pony breed's profile: its name, bands, read figures and body, the horse's
 * with the small ponies' bone fractions (`EQUINE_INDICES`), which no source
 * gives for a single breed, so every breed shares them.
 *
 * @param _breed The breed, which the bone fractions do not tell apart.
 * @param figures The breed's read figures (`MEASURES`).
 */
export function profilePonyRecipe(
  _breed: AutoMovieArchetypePony.Breed,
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
    bones: EQUINE_BONE_BANDS,
    figures,
    body: {
      ...HORSE_BODY,
      lengths: lengthsEquineIndices(EQUINE_INDICES.smallPony),
    },
  };
}
