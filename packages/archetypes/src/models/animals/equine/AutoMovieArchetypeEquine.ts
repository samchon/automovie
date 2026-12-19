import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { massEquineArchetype } from "../../../internal/equine-body-placement/massEquineArchetype";
import { EQUINE_SADDLE_BEHIND } from "../../../internal/equine-equipment/EQUINE_SADDLE_BEHIND";
import { createEquidArchetype } from "../../../internal/equine-equipment/createEquidArchetype";
import { HORSE_JENSEN_MEANS } from "../../../internal/quadruped-anatomy/HORSE_JENSEN_MEANS";
import type { AutoMovieArchetypeQuadrupedBody } from "../domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * The equid model `AutoMovieArchetypeHorse`, `AutoMovieArchetypePony`,
 * `AutoMovieArchetypeDonkey`, `AutoMovieArchetypeMule` and
 * `AutoMovieArchetypeFoal` share: one build, one tack set, one dimension set
 * and one mass law, so every equid offers the same contacts and is ridden,
 * driven and packed the same way.
 *
 * - Build: an equid is the shared quadruped body
 *   (`AutoMovieArchetypeQuadrupedBody`) drawn by a profile (`IProfile`): its
 *   name under each tack, its bands, any read figures, its girth's ratio to
 *   its height and its proportions. `equid` builds the model from a profile.
 * - Breed: a horse cohort whose profile replaces the warmblood one (`Breed`); a
 *   pony's breeds are `AutoMovieArchetypePony.Breed`, read figures rather than
 *   a profile change.
 * - Tack: what the equid wears (`Tack`) decides which contacts (`Affordance`) it
 *   offers and which tack parts it carries.
 * - Dimensions: the withers height scales every bone; the girth follows the
 *   height by the profile and the mass follows both by `mass`, unless a model
 *   was weighed whole.
 *
 * The model faces `+Z` with its left on `+X`, stands square on level ground
 * with the middle of its trunk over the origin, and measures in metres and
 * kilograms.
 */
export namespace AutoMovieArchetypeEquine {
  /**
   * The riding, harness, combined, pack and untacked configurations, and the
   * alternative mounted supports: a bareback bridle, a side saddle and a
   * vaulting surcingle, a double saddle and a trick saddle.
   */
  export type Tack =
    | "saddle"
    | "harness"
    | "both"
    | "pack"
    | "bare"
    | "bareback"
    | "sidesaddle"
    | "surcingle"
    | "double"
    | "trick";

  /**
   * The alternative mounted supports, which a profile may leave unnamed: the
   * model then takes the producer's name.
   */
  export type Alternative =
    | "bareback"
    | "sidesaddle"
    | "surcingle"
    | "double"
    | "trick";

  /**
   * The tacks a profile may leave unnamed: the untacked equid and the
   * alternative supports.
   */
  export type Unnamed = "bare" | Alternative;

  /** The tacks every profile names. */
  export type Named = Exclude<Tack, Unnamed>;

  /**
   * The model's name under each tack: required for the named tacks, optional
   * for the others.
   */
  export type Names = Readonly<
    Record<Named, string> & Partial<Record<Unnamed, string>>
  >;

  /** Every tack the equid builder admits. */
  export const TACKS: readonly Tack[] = [
    "saddle",
    "harness",
    "both",
    "pack",
    "bare",
    "bareback",
    "sidesaddle",
    "surcingle",
    "double",
    "trick",
  ];

  /**
   * The horse cohorts with their own profile: the warmblood default, the
   * Icelandic horse, and the ambling breeds: the Tennessee Walking Horse
   * (`walking`), the racking horse, the Missouri Fox Trotter, the Peruvian
   * Paso and the Paso Fino.
   */
  export type Breed =
    | "warmblood"
    | "icelandic"
    | "walking"
    | "racking"
    | "foxTrotter"
    | "peruvian"
    | "pasoFino";

  /**
   * The joint and contact ids.
   *
   * Under every tack:
   *
   * - `AutoMovieArchetypeQuadrupedBody.Bone`: each bone's joint on the bone that
   *   carries it.
   * - `groomLeft`, `groomRight`: each side of the barrel to brush, `+X`
   *   backward along the coat.
   * - `poll`: the top of the head a headstall crosses; `headgear`: the head's
   *   socket a halter's seat is laid on, `+Y` along the head.
   * - `saddle`: the top of the back, where a saddle's middle lies, `+Y` out of
   *   the back.
   * - `udder`: the mare's udder a foal suckles at, 0.3 of the trunk from its rear
   *   and 0.15 m below the barrel's underside, `+Y` up.
   * - `leftForeHoof`, `rightForeHoof`, `leftHindHoof`, `rightHindHoof`: each foot
   *   to hold up, gripped round the pastern.
   * - `aimNeck`, `aimHead`, `aimShoulder`, `aimBarrel`, `aimHindquarters`: the
   *   regions another equid aims a bite, a strike or a kick at.
   *
   * Under the tack that has them:
   *
   * - `seat`: the saddle's seat, facing forward.
   * - `pommel`, `cantle`: the front and the back of the saddle, gripped when
   *   mounting.
   * - `leftStirrup`, `rightStirrup`: the stirrups' treads on `+X` and `-X`, each
   *   hanging its drop below the saddle.
   * - `leftStirrupSwing`, `rightStirrupSwing`: hinges where the leathers leave
   *   the barrel, about which each leather's free run and its iron swing out,
   *   in degrees outward; `leftStirrupLevel`, `rightStirrupLevel`: hinges at
   *   the irons' eyes that follow their swings back, so each iron and its tread
   *   hang plumb. A mounting rider's legs set the swings, as far as each foot
   *   needs to bear in its iron clear of the barrel; at rest the irons hang
   *   against the barrel.
   * - `leftStirrupLeather`, `rightStirrupLeather`: sliders along each
   *   leather's free run from where it leaves the barrel, riding its swing and
   *   carrying the iron; travel lengthens the tread's drop, reverse travel
   *   shortens it, in metres, within the leathers' range (`travel` and
   *   `reverse` on the affordance). At rest each tread keeps its drawn
   *   `stirrupDrop`.
   * - `leftRein`, `rightRein`: the reins where the hands hold them above the
   *   withers, each frame at the middle of the held run, which runs forward to
   *   the mouth.
   * - `lead`: the middle of the lead rope's held run beside the head on the
   *   equid's left, running up to the halter.
   * - `hitch`: in harness, the middle between the tugs at the driving saddle,
   *   where a cart's shafts are held and its `coupling` is drawn from.
   * - `leftDraft`, `rightDraft`: in harness, where a trace leaves the breast
   *   collar; `leftBit`, `rightBit`, `leftRing`, `rightRing`, `leftTerret`,
   *   `rightTerret`: the bit, the collar's ring and the saddle's terret each
   *   driving line runs from and through.
   * - `leftLoad`, `rightLoad`: under a pack saddle, the middle of each side's
   *   pad, facing out, where a load rests.
   * - `tie`: under a pack saddle, the pads' back on the spine, where a following
   *   animal's lead is made fast in a pack string.
   * - `fixedHead`, `leapingHead`: on a side saddle, the upper pommel the right
   *   thigh goes over and the lower one over the left thigh.
   * - `leftHandle`, `rightHandle`, `pad`: on a vaulting surcingle, its two
   *   handles and the back pad's top.
   * - `mane`: under a riding saddle, a handful of mane on the crest a rider
   *   grips.
   * - `pillion`: under a riding saddle with a pillion pad (`tack` `double`), the
   *   passenger's seat astride on the loins behind the cantle.
   * - `horn`, `leftHandhold`, `rightHandhold`, `leftStrap`, `rightStrap`,
   *   `hippodrome`: on a trick saddle (`tack` `trick`), its tall horn, the
   *   handholds on each side of the pommel, the foot straps on each side for
   *   the drags and the hippodrome strap across the seat a standing rider's
   *   feet go under.
   *
   * A tack lacks the ids of the others; the `lead` is the riding saddle's and
   * the pack saddle's.
   */
  export type Affordance =
    | AutoMovieArchetypeQuadrupedBody.Bone
    | "groomLeft"
    | "groomRight"
    | "poll"
    | "headgear"
    | "saddle"
    | "leftForeHoof"
    | "rightForeHoof"
    | "leftHindHoof"
    | "rightHindHoof"
    | "aimNeck"
    | "aimHead"
    | "aimShoulder"
    | "aimBarrel"
    | "aimHindquarters"
    | "udder"
    | "leftDraft"
    | "rightDraft"
    | "leftBit"
    | "rightBit"
    | "leftRing"
    | "rightRing"
    | "leftTerret"
    | "rightTerret"
    | "seat"
    | "pommel"
    | "cantle"
    | "leftStirrup"
    | "rightStirrup"
    | "leftStirrupSwing"
    | "rightStirrupSwing"
    | "leftStirrupLevel"
    | "rightStirrupLevel"
    | "leftStirrupLeather"
    | "rightStirrupLeather"
    | "leftRein"
    | "rightRein"
    | "lead"
    | "hitch"
    | "leftLoad"
    | "rightLoad"
    | "tie"
    | "fixedHead"
    | "leapingHead"
    | "leftHandle"
    | "rightHandle"
    | "pad"
    | "mane"
    | "pillion"
    | "horn"
    | "leftHandhold"
    | "rightHandhold"
    | "leftStrap"
    | "rightStrap"
    | "hippodrome";

  /**
   * The dimensions, metres unless stated:
   *
   * - `withersHeight`: the withers above the ground, which scales every bone.
   * - `mass`: body mass, kilograms: the read mass of a model weighed whole, else
   *   `mass` of the height and the girth.
   * - `girth`: the heart girth's circumference, the perimeter of the barrel's
   *   oval section the rider's legs lie round: the profile's ratio of the
   *   height (`IProfile.girth`), or its read figure.
   * - `seatSize`: the saddle's seat from the pommel's nail to the cantle, one of
   *   `SEATS`.
   * - `stirrupDrop`: a stirrup's tread below the saddle's seat.
   * - `stirrupWidth`: the tread's width.
   * - `reinWidth`: a rein's width, one of `REINS`.
   * - `tempo`: how far this equid's stride time lies from the mean, in standard
   *   deviations.
   * - `breechingDrop`: in harness, the breeching's seat below the point of
   *   buttock.
   * - `croupClearance`: under a pack saddle, the croup piece's end above the
   *   tail's root, a packer's hand's breadth.
   */
  export type Dimension =
    | "withersHeight"
    | "mass"
    | "girth"
    | "seatSize"
    | "stirrupDrop"
    | "stirrupWidth"
    | "reinWidth"
    | "tempo"
    | "breechingDrop"
    | "croupClearance"
    | Bone;

  /**
   * The bone lengths a profile may state as a dimension, as fractions of the
   * height at the withers, where its source does not measure what the body's
   * slot holds: the fore digit, the hind cannon with its tarsus, the hind digit
   * and the trunk's span from shoulder to hip. A profile without them keeps its
   * body's own lengths.
   */
  export type Bone = "foreDigit" | "hindCannon" | "hindDigit" | "trunkSpan";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    withersHeight: "m",
    mass: "kg",
    girth: "m",
    seatSize: "m",
    stirrupDrop: "m",
    stirrupWidth: "m",
    reinWidth: "m",
    tempo: "",
    breechingDrop: "m",
    croupClearance: "m",
    foreDigit: "",
    hindCannon: "",
    hindDigit: "",
    trunkSpan: "",
  };

  /**
   * The dimensions that follow from others (`girth`, `mass`) or are a read
   * model's (`seatSize`, `reinWidth`).
   */
  export type Derived = "girth" | "mass" | "seatSize" | "reinWidth";

  /** The dimensions drawn from a band. */
  export type Free = Exclude<Dimension, Derived | Bone>;

  /**
   * The parameters every equid producer takes: the tack, the seat and the reins
   * by their read sizes, any free dimension fixed inside its band, and the id.
   */
  export interface IParams extends Partial<Record<Free, number>> {
    /** The saddle's seat size; drawn from the seed when absent. */
    seat?: Seat;

    /** The reins' width; drawn from the seed when absent. */
    rein?: Rein;

    /** What the equid wears; `saddle` when absent. */
    tack?: Tack;

    /** The model's id, unique in a scene; the producer's name when absent. */
    id?: string;
  }

  /**
   * The saddle's middle behind the shoulder joints, metres: an estimate, no
   * source read gives it. A harness's tugs hang on the saddle pad there, so a
   * cart's shafts are held there too.
   */
  export const SADDLE: number = EQUINE_SADDLE_BEHIND;

  /**
   * An equid of a profile with its tack: the shared quadruped body in the
   * profile's proportions, under the chosen tack as
   * `AutoMovieArchetypeHorse.create` describes it. A saddle's read weight is
   * added on top of the equid's own mass, and every tack part whose weight no
   * maker states is massless.
   *
   * @param profile The equid's name, bands and body.
   * @param params The tack, the seat and reins by their read sizes, and any
   *   free dimension the author fixes.
   * @param seed Seed for profile dimensions the author leaves open.
   * @returns The equid or all independent construction findings.
   */
  export function equid(
    profile: IProfile,
    params: IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<Affordance, Dimension> {
    return createEquidArchetype(
      {
        archetype: profile.archetype,
        axis: "breed",
        profiles: { [profile.archetype]: profile },
      },
      params,
      seed,
    );
  }

  /** An equid's build: what `equid` builds one from. */
  export interface IProfile {
    /**
     * The producer's name, which refusals carry and the species is found by; a
     * foal's is the horse's.
     */
    archetype: string;

    /** The model's name under each tack. */
    names: Names;

    /** The band of each free dimension the read figures do not give. */
    bands: Readonly<Partial<Record<Free, IAutoMovieModelBand>>>;

    /**
     * The band of each bone length the profile's source does not measure, which
     * replaces the body's own length for that slot; each is provisional.
     */
    bones?: Readonly<Partial<Record<Bone, IAutoMovieModelBand>>>;

    /**
     * A read model's figures, such as a pony breed's height at the withers and
     * girth, laid over the drawn dimensions; absent for the horse, whose height
     * is drawn.
     */
    figures?: Readonly<Partial<Record<Dimension, number>>>;

    /**
     * The heart girth over the height at the withers; absent where `figures`
     * give the girth itself.
     */
    girth?: number;

    /**
     * The read mass of a model weighed whole, kilograms; absent, the mass
     * follows the height and the girth by `mass`.
     */
    mass?: number;

    /** The body's proportions. */
    body: AutoMovieArchetypeQuadrupedBody.IBody;
  }

  /** A measured cohort's mean size. */
  export interface IMeans {
    /** The height at the withers, metres. */
    withers: number;

    /** The heart girth, metres. */
    girth: number;

    /** The body mass, kilograms. */
    mass: number;
  }

  /**
   * The measured warmbloods every equid's size is anchored on, means: withers
   * 172 cm, heart girth 204 cm and body weight 640 kg, weighed on a scale
   * (Jensen et al. 2019, Acta Vet Scand 61, Table 2, 38 adult warmbloods,
   * https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6933663/fullTextXML).
   * The paper reports no relation between the measures, so the relation is
   * `mass`'s law.
   */
  export const JENSEN: Readonly<IMeans> = HORSE_JENSEN_MEANS;

  /**
   * An equid's mass from its height at the withers and its heart girth, where
   * no mass was read with its size: the warmbloods' mean mass scaled by the
   * girth's ratio squared times the height's.
   *
   * The girth-based equine weight formulas take mass as proportional to the
   * heart girth squared times the body's length (Carroll and Huntington 1988,
   * Equine Vet J 20:41), the volume of a barrel; the length is taken as
   * proportional to the height at the withers, as isometric similarity scales
   * every length together. Anchored on `JENSEN`'s means, an equid whose girth
   * is in the warmbloods' proportion to its height has the mass the cube of its
   * height gives. A model weighed whole carries its own read mass instead
   * (`IProfile.mass`).
   *
   * @param withers The height at the withers, metres.
   * @param girth The heart girth, metres.
   * @returns The mass, kilograms.
   */
  export function mass(withers: number, girth: number): number {
    return massEquineArchetype(withers, girth);
  }

  /**
   * The seat sizes, inches: Wintec's 16, 16.5, 17, 17.5 and 18 in seats,
   * measured from the saddle nail to the middle of the cantle
   * (https://wintec-saddles.com.au/pages/measuring-your-seat-size).
   */
  export type Seat = "16in" | "16.5in" | "17in" | "17.5in" | "18in";

  /** Each seat size's seat, metres. */
  export const SEATS: Readonly<
    Record<Seat, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "16in": { seatSize: 16 * AutoMovieArchetypeUnits.INCH },
    "16.5in": { seatSize: 16.5 * AutoMovieArchetypeUnits.INCH },
    "17in": { seatSize: 17 * AutoMovieArchetypeUnits.INCH },
    "17.5in": { seatSize: 17.5 * AutoMovieArchetypeUnits.INCH },
    "18in": { seatSize: 18 * AutoMovieArchetypeUnits.INCH },
  };

  /**
   * The rein widths: Dover Saddlery's snaffle reins, 5/8 and 3/4 in wide
   * (https://www.doversaddlery.com/pages/reins-for-english-riding-disciplines).
   */
  export type Rein = "5/8in" | "3/4in";

  /** Each rein's width, metres. */
  export const REINS: Readonly<
    Record<Rein, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "5/8in": { reinWidth: (5 / 8) * AutoMovieArchetypeUnits.INCH },
    "3/4in": { reinWidth: (3 / 4) * AutoMovieArchetypeUnits.INCH },
  };
}
