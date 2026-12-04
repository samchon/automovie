import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypePony } from "../../animals/AutoMovieArchetypePony";
import { EquineSegments } from "../equine-body-placement/EquineSegments";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";

/*
 * The recipe values AutoMovieArchetypePony publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace PonyRecipe {
  /* The producer's name. */
  export const ARCHETYPE: string = "pony";

  /*
   * Each breed's read figures, the default first: its mean height at the
   * withers and heart girth in Brooks et al. 2010's published rows
   * (`EquineSegments.BREEDS`), in metres.
   */
  export const MEASURES: Readonly<
    Record<
      AutoMovieArchetypePony.Breed,
      Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>
    >
  > = {
    shetland: measures(EquineSegments.BREEDS.shetland),
    welshMountain: measures(EquineSegments.BREEDS.welshMountain),
    welshPony: measures(EquineSegments.BREEDS.welshPony),
    dartmoor: measures(EquineSegments.BREEDS.dartmoor),
    connemara: measures(EquineSegments.BREEDS.connemara),
  };

  /*
   * The band of each dimension a pony draws: the horse's tack and tempo, which
   * the rider's hand and foot and the gait's spread set, not the pony's size;
   * its height is its breed's (`MEASURES`).
   */
  export const BANDS: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Free, IAutoMovieArchetypeBand>>
  > = {
    stirrupDrop: HORSE_BANDS.stirrupDrop,
    stirrupWidth: HORSE_BANDS.stirrupWidth,
    tempo: HORSE_BANDS.tempo,
    breechingDrop: HORSE_BANDS.breechingDrop,
  };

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

  export function measures(
    breed: EquineSegments.IBreed,
  ): Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>> {
    return {
      withersHeight: breed.withers * AutoMovieArchetypeUnits.CENTIMETRE,
      girth: breed.girth * AutoMovieArchetypeUnits.CENTIMETRE,
    };
  }
}
