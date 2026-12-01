import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeEquine } from "../AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../AutoMovieArchetypeHorse";
import type { AutoMovieArchetypePony } from "../AutoMovieArchetypePony";
import { EquineSegments } from "../equine/EquineSegments";

/*
 * The recipe values AutoMovieArchetypePony publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PonyRecipe {
  /*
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
      archetype: AutoMovieArchetypePony.ARCHETYPE,
      names: {
        saddle: "saddle pony",
        harness: "driving pony",
        both: "postilion pony",
        pack: "pack pony",
      },
      bands: AutoMovieArchetypePony.BANDS,
      figures,
      girth: (): number => figures.girth!,
      table: AutoMovieArchetypeHorse.PROFILE.table,
      body: {
        ...AutoMovieArchetypeHorse.BODY,
        lengths: EquineSegments.lengths(EquineSegments.BREEDS[breed]),
      },
    };
  }

  export function measures(
    breed: EquineSegments.IBreed,
  ): Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>> {
    return {
      withersHeight: breed.withers * AutoMovieArchetypeUnits.CENTIMETRE,
      girth: breed.girth * AutoMovieArchetypeUnits.CENTIMETRE,
    };
  }
}
