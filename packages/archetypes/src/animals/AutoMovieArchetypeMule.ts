import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";
import { MuleRecipe } from "./internal/MuleRecipe";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { HORSE_BANDS } from "./equine/HORSE_BANDS";

/** Public operations for Auto Movie Archetype Mule. */
export namespace AutoMovieArchetypeMule {
  /**
   * A mule with its tack: the horse's build (`AutoMovieArchetypeEquine.equid`)
   * at a mule's size, under a riding saddle, in a driving harness or under a
   * pack saddle, with the horse's contacts.
   *
   * The mule is given or drawn whole by sex
   * (`AutoMovieArchetypeDrawSession.model`, its figures `MEASURES`): the mean
   * female or male of 94 weighed working mules (Velásquez Mosquera et al.
   * 2020), its height at the withers, heart girth and weighed mass all that
   * sex's, so a mule is one sex's body, never a blend. Its bones are the
   * horse's fractions of the height, an estimate: no study measures a mule's
   * segments. It rides the horse's measured gaits scaled to its height
   * (`AutoMovieArchetypeQuadruped.SPECIES`). The added ear plates transfer a
   * separate same-sex Araucan donor's paired means of ear length, breadth and
   * height. Their thickness and diagonal neutral pose are authored rectangular
   * proxies, not anatomy.
   *
   * @param params The sex, the tack and any dimension the author fixes.
   * @param seed The seed that draws the sex and every dimension left free
   *   inside its band; absent, the female, and each dimension the middle of its
   *   band.
   * @returns The mule.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band
   *   (the height is the sex's own, so fixing it is refused).
   */
  export function create(
    params: AutoMovieArchetypeMule.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
        AutoMovieArchetypeMule.ARCHETYPE,
        AutoMovieArchetypeEquine.UNITS,
        seed,
        params,
      );
    const sex: AutoMovieArchetypeDrawSession.IModel<
      AutoMovieArchetypeMule.Sex,
      AutoMovieArchetypeEquine.Dimension
    > = draw.model<AutoMovieArchetypeMule.Sex>(
      "sex",
      params.sex,
      AutoMovieArchetypeMule.MEASURES,
    );
    return AutoMovieArchetypeEquine.equid(
      MuleRecipe.profile(sex.figures, sex.name!),
      params,
      draw,
    );
  }

  /** The producer's name. */
  export const ARCHETYPE: string = "mule";

  /** The mule's sex, which selects its read body figures. */
  export type Sex = "female" | "male";

  /**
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

  /**
   * The parameters: the sex, the tack, and any free dimension fixed to a value
   * inside its band.
   */
  export interface IParams extends AutoMovieArchetypeEquine.IParams {
    /** The sex; drawn from the seed when absent. */
    sex?: Sex;
  }

  /**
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

  /**
   * A mule sex's profile: unchanged read body/mass and explicitly transferred
   * ear plates.
   *
   * @param figures The sex's read figures (`MEASURES`).
   * @param sex The ear donor's sex; female when absent.
   * @returns The profile.
   */
  export function profile(
    figures: Readonly<
      Partial<Record<AutoMovieArchetypeEquine.Dimension, number>>
    >,
    sex: Sex = "female",
  ): AutoMovieArchetypeEquine.IProfile {
    return MuleRecipe.profile(figures, sex);
  }
}
