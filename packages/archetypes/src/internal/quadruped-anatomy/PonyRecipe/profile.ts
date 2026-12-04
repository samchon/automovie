import type { AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../../animals/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypePony } from "../../../animals/AutoMovieArchetypePony";
import * as EquineSegments from "../../equine-body-placement/EquineSegments";

import { ARCHETYPE } from "./ARCHETYPE";
import { BANDS } from "./BANDS";

/**
 * A pony breed's profile: its name, bands, read figures and body, the horse's
 * with its own bone fractions.
 *
 * @param breed The breed.
 * @param figures The breed's read figures (`MEASURES`).
 * @returns The profile.
 */
export function profile(
  breed: AutoMovieArchetypePony.Breed,
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>
  >,
): AutoMovieArchetypeEquine.IProfile {
  return {
    archetype: ARCHETYPE,
    names: {
      saddle: "saddle pony",
      harness: "driving pony",
      both: "postilion pony",
      pack: "pack pony",
    },
    bands: BANDS,
    figures,
    girth: (): number => figures.girth!,
    table: AutoMovieArchetypeHorse.PROFILE.table,
    body: {
      ...AutoMovieArchetypeHorse.BODY,
      lengths: EquineSegments.lengths(EquineSegments.BREEDS[breed]),
    },
  };
}
