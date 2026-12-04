import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import type { AutoMovieArchetypeMule } from "../../animals/AutoMovieArchetypeMule";
import { EquineEarProfiles } from "../equine-animation-data/EquineEarProfiles";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";

/*
 * The recipe values AutoMovieArchetypeMule publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace MuleRecipe {
  /* The producer's name. */
  export const ARCHETYPE: string = "mule";

  /*
   * Each sex's read figures, the default first: Velásquez Mosquera, Corrales
   * Alvarez and Bespalhok Jacometo 2020, Acta Sci Anim Sci 42:e46379, p. 3,
   * Table 1, means of 55 females and 39 males, each weighed: height at the
   * withers 130.40 and 135.28 cm, thoracic perimeter 147.85 and 152.58 cm, body
   * weight 275.36 and 298.88 kg
   * (https://www.redalyc.org/journal/3031/303162575011/303162575011.pdf).
   */
  export const MEASURES: Readonly<
    Record<
      AutoMovieArchetypeMule.Sex,
      Readonly<Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>>
    >
  > = {
    female: {
      withersHeight: 130.4 * AutoMovieArchetypeUnits.CENTIMETRE,
      girth: 147.85 * AutoMovieArchetypeUnits.CENTIMETRE,
      mass: 275.36,
    },
    male: {
      withersHeight: 135.28 * AutoMovieArchetypeUnits.CENTIMETRE,
      girth: 152.58 * AutoMovieArchetypeUnits.CENTIMETRE,
      mass: 298.88,
    },
  };

  /*
   * The band of each dimension a mule draws: the horse's tack and tempo, which
   * the rider's hand and foot and the gait's spread set, not the mule's size;
   * its height is its sex's (`MEASURES`).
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
          ears: EquineEarProfiles.mule(sex),
        },
      },
    };
  }
}
