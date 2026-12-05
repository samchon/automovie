import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";
import { muleEquineEarProfiles } from "../equine-animation-data/muleEquineEarProfiles";

import { MULE_RECIPE_ARCHETYPE } from "./MULE_RECIPE_ARCHETYPE";
import { MULE_RECIPE_BANDS } from "./MULE_RECIPE_BANDS";

/**
 * A mule sex's profile: unchanged read body/mass and explicitly transferred
 * ear plates.
 *
 * @param figures The sex's read figures (`MEASURES`).
 * @param sex Ear donor sex, female for the legacy one-argument profile call.
 */
export function profileMuleRecipe(
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>
  >,
  sex: AutoMovieArchetypeMule.Sex = "female",
): AutoMovieArchetypeEquine.IProfile {
  return {
    archetype: MULE_RECIPE_ARCHETYPE,
    names: {
      saddle: "saddle mule",
      harness: "driving mule",
      both: "postilion mule",
      pack: "pack mule",
    },
    bands: MULE_RECIPE_BANDS,
    figures,
    girth: (): number => figures.girth!,
    mass: figures.mass!,
    table: AutoMovieArchetypeHorse.PROFILE.table,
    body: {
      ...AutoMovieArchetypeHorse.BODY,
      head: {
        ...AutoMovieArchetypeHorse.BODY.head,
        ears: muleEquineEarProfiles(sex),
      },
    },
  };
}
