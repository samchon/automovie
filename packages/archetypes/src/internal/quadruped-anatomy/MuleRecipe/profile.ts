import type { AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../../animals/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeMule } from "../../../animals/AutoMovieArchetypeMule";
import { mule } from "../../equine-animation-data/EquineEarProfiles";

import { ARCHETYPE } from "./ARCHETYPE";
import { BANDS } from "./BANDS";

/**
 * A mule sex's profile: unchanged read body/mass and explicitly transferred
 * ear plates.
 *
 * @param figures The sex's read figures (`MEASURES`).
 * @param sex Ear donor sex, female for the legacy one-argument profile call.
 * @returns The profile.
 */
export function profile(
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>
  >,
  sex: AutoMovieArchetypeMule.Sex = "female",
): AutoMovieArchetypeEquine.IProfile {
  return {
    archetype: ARCHETYPE,
    names: {
      saddle: "saddle mule",
      harness: "driving mule",
      both: "postilion mule",
      pack: "pack mule",
    },
    bands: BANDS,
    figures,
    girth: (): number => figures.girth!,
    mass: figures.mass!,
    table: AutoMovieArchetypeHorse.PROFILE.table,
    body: {
      ...AutoMovieArchetypeHorse.BODY,
      head: {
        ...AutoMovieArchetypeHorse.BODY.head,
        ears: mule(sex),
      },
    },
  };
}
