import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";
import { EquineEarProfiles } from "../internal/equine-animation-data/EquineEarProfiles";
import { EquineSegments } from "../internal/equine-body-placement/EquineSegments";
import { HORSE_BANDS } from "../internal/equine-animation-data/HORSE_BANDS";
import { AutoMovieArchetypeDonkeyData } from "../internal/quadruped-anatomy/AutoMovieArchetypeDonkeyData";

/**
 * Constructs the donkey archetype from its recipe, with its constants and
 * profile.
 */
export namespace AutoMovieArchetypeDonkey {
  /**
   * A donkey with its tack: the horse's build
   * (`AutoMovieArchetypeEquine.equid`) at a donkey's size and proportions,
   * under a riding saddle, in a driving harness or under a pack saddle, with
   * the horse's contacts.
   *
   * Its height at the withers is drawn over the range of 200 weighed working
   * donkeys (López-Yáñez et al. 2025); its heart girth is that height in the
   * sample's mean proportion, the paper giving no relation between its
   * measures, and its mass follows the two by the equids' one law
   * (`AutoMovieArchetypeEquine.mass`). Its bones are the horse's fractions of
   * the height, each measured one scaled by the American Mammoth Jackstock's
   * surface measure against the Thoroughbred's, the one donkey breed Brooks et
   * al. 2010 measure in number, standing for the donkey. It rides the horse's
   * measured gaits scaled to its height
   * (`AutoMovieArchetypeQuadruped.SPECIES`). Its ears' length and width
   * transfer a separate male Halari reference through estimated height ratios.
   * The ear plates' thickness and diagonal neutral pose are authored coarse
   * geometry, not Veracruz measurements.
   *
   * @param params The tack and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The donkey.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeEquine.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > {
    return AutoMovieArchetypeEquine.equid(
      AutoMovieArchetypeDonkey.PROFILE,
      params,
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
        AutoMovieArchetypeDonkey.ARCHETYPE,
        AutoMovieArchetypeEquine.UNITS,
        seed,
        params,
      ),
    );
  }
  /** The producer's name. */
  export const ARCHETYPE: string = "donkey";

  /**
   * A donkey's heart girth over its height at the withers: the Veracruz
   * sample's mean thoracic perimeter over its mean height, 121.2 over 112.62
   * cm.
   */
  export const GIRTH: number = 121.2 / 112.62;

  /**
   * The band of each dimension a donkey draws: its height over the weighed
   * sample's range, and the horse's tack and tempo, which the rider's hand and
   * foot and the gait's spread set, not the donkey's size.
   */
  export const BANDS: Readonly<
    Partial<Record<AutoMovieArchetypeEquine.Free, IAutoMovieArchetypeBand>>
  > = {
    withersHeight: AutoMovieArchetypeBand.metres(
      0.93,
      1.27,
      AutoMovieArchetypeDonkeyData.VERACRUZ,
    ),
    stirrupDrop: HORSE_BANDS.stirrupDrop,
    stirrupWidth: HORSE_BANDS.stirrupWidth,
    tempo: HORSE_BANDS.tempo,
    breechingDrop: HORSE_BANDS.breechingDrop,
  };

  /**
   * The donkey's profile: its girth in the sample's proportion to its height,
   * and the jackstock's bone fractions.
   */
  export const PROFILE: AutoMovieArchetypeEquine.IProfile = {
    archetype: ARCHETYPE,
    names: {
      saddle: "saddle donkey",
      harness: "driving donkey",
      both: "postilion donkey",
      pack: "pack donkey",
    },
    bands: BANDS,
    girth: (withers: number): number => withers * GIRTH,
    table: AutoMovieArchetypeHorse.PROFILE.table,
    body: {
      ...AutoMovieArchetypeHorse.BODY,
      lengths: EquineSegments.lengths(EquineSegments.BREEDS.mammothJackstock),
      head: {
        ...AutoMovieArchetypeHorse.BODY.head,
        ears: EquineEarProfiles.donkey(),
      },
    },
  };
}
