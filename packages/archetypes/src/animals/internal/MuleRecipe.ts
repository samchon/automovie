import type { AutoMovieArchetypeEquine } from "../AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeMule } from "../AutoMovieArchetypeMule";
import { EquineEarProfiles } from "../equine/EquineEarProfiles";

/*
 * The recipe values AutoMovieArchetypeMule publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace MuleRecipe {
  /*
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
      archetype: AutoMovieArchetypeMule.ARCHETYPE,
      names: {
        saddle: "saddle mule",
        harness: "driving mule",
        both: "postilion mule",
        pack: "pack mule",
      },
      bands: AutoMovieArchetypeMule.BANDS,
      figures,
      girth: (): number => figures.girth!,
      mass: figures.mass!,
      table: AutoMovieArchetypeHorse.PROFILE.table,
      body: {
        ...AutoMovieArchetypeHorse.BODY,
        head: {
          ...AutoMovieArchetypeHorse.BODY.head,
          ears: EquineEarProfiles.mule(sex),
        },
      },
    };
  }
}
