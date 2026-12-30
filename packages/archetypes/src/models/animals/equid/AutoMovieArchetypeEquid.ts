import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HORSE_COLORS } from "../../../internal/quadruped-anatomy/HORSE_COLORS";
import { HORSE_JENSEN_MEANS } from "../../../internal/quadruped-anatomy/HORSE_JENSEN_MEANS";
import { EQUID_AIMS } from "../../../internal/tack/EQUID_AIMS";
import { TACK_COLORS } from "../../../internal/tack/TACK_COLORS";
import { TACK_FITTINGS } from "../../../internal/tack/TACK_FITTINGS";
import { createEquidArchetype } from "../../../internal/tack/createEquidArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeQuadrupedBody } from "../domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../domestic/AutoMovieArchetypeQuadrupedLead";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareEquidPart } from "../../../internal/animal-parts/declareEquidPart";

/** Equids face +Z with their left on +X. Lengths are metres and masses kilograms. */
export namespace AutoMovieArchetypeEquid {
  /** Body proportions belong to this specimen, including its distal limbs and ears. */
  export interface IBody {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /** The compiler distributes the residual mass after weighing the tack. */
    body: Omit<AutoMovieArchetypeQuadrupedBody.IBody, "mass" | "colors"> & { mass?: never };
    /** What differs from {@link COAT_COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Coated, string>>>;
    /** Only a nursing mare supplies a contact below the barrel. */
    udder?: { station: number; drop: number };
    withersHeight: number;
    girth: number;
    /** Weighed total including all worn equipment. */
    mass: number;
    /** Centre of the intended saddle site behind the shoulder joints. */
    saddleBehind: number;
    /** Measured limb joint angles that replace the horse's. */
    angles?: AutoMovieArchetypeQuadrupedBody.IBuild["angles"];
    /** Joint ranges that replace the horse's and those borrowed from a dog. */
    ranges?: AutoMovieArchetypeQuadrupedBody.IRanges;

    /** Where another equid aims at the body, each the one of `AIMS` where it is absent. */
    aims?: Partial<IAims>;
  }

  /** What of the animal has a color of its own: the `coat` and the `tail`. */
  export type Coated = keyof typeof HORSE_COLORS;

  /** The authored colors of an equid whose author states none, a bay horse's. */
  export const COAT_COLORS: Readonly<Record<Coated, string>> = HORSE_COLORS;

  /**
   * The places of the aimed sites along their own bones, shares from the end by which
   * the bone hangs on the one before it.
   */
  export interface IAims {
    aimNeck: number;
    aimHead: number;
    /** Along the trunk, whose far end lies at the shoulders. */
    aimShoulder: number;
    /** Along the trunk too. */
    aimBarrel: number;
    aimHindquarters: number;
  }

  /** The middles of the bones, the cheek and the point of the shoulder. */
  export const AIMS: Readonly<IAims> = EQUID_AIMS;

  /**
   * The sizes of tack that no measurement of the horse or rider gives, metres
   * unless stated.
   */
  export interface IFittings {
    /** The riding saddle's shell. */
    tree: {
      /** Thickness of the shell; its lower half clears the spine. */
      deck: number;
      /** Width at the broad pan and at the waist ahead of it. */
      broad: number;
      twist: number;
      /** Gap between the two panels over the spine. */
      channel: number;
      /** The pommel's and cantle's rolls: radius, half their width, and their height over the deck. */
      gripRadius: number;
      gripHalf: number;
      gripRise: number;
      /** The stirrup bars ahead of the saddle's middle and over the back. */
      bar: number;
      barHeight: number;
    };
    /** The stirrup iron and its leather. */
    stirrup: {
      /** The iron's overall height and the clear width of its eye. */
      height: number;
      eye: number;
      /** The tread's length along the foot and its thickness. */
      depth: number;
      thickness: number;
      /** Height of the iron's foot below the tread, a share of that thickness. */
      base: number;
      /** Radius of the iron's round stock and of the leather. */
      steel: number;
      leather: number;
      /** How far outside the barrel's widest point the tread's middle hangs. */
      clear: number;
    };
    /** The reins between the mouth and the hands. */
    reins: {
      /** The bit's ring beside the mouth's middle, a share of the withers' height. */
      ring: number;
      /** Each hand beside the spine, over the back and behind the shoulder joints. */
      apart: number;
      rise: number;
      short: number;
    };
    /** The lead rope. */
    lead: {
      diameter: number;
      /** The halter's ring from the nose, shares of the withers' height. */
      ring: { x: number; z: number };
      /** The handler's hand from the nose. */
      hand: { x: number; y: number; z: number };
    };
    /** The side saddle's seat and its two heads, from the front of the seat's top. */
    side: {
      thickness: number;
      /** The fixed head's radius, the places of its foot and its end, and its held length. */
      fixed: number;
      fixedFrom: number;
      fixedTo: number;
      hold: number;
      /** The leaping head's radius and its two ends. */
      leaping: number;
      leapingFrom: { x: number; y: number; z: number };
      leapingTo: { x: number; y: number; z: number };
      /** How far past the spine the rider's seat reaches. */
      spine: number;
      /** The stirrup bar ahead of the saddle's middle and over the back. */
      bar: number;
      barHeight: number;
    };
    /** The vaulting surcingle's top and its handles. */
    surcingle: {
      width: number;
      thickness: number;
      depth: number;
      /** Radius of a handle's grip and of its posts. */
      grip: number;
      post: number;
      /** The seat behind the pad's front. */
      seat: number;
    };
    /** The trick rider's fittings. */
    trick: {
      /** The horn's radius and held length. */
      horn: number;
      hold: number;
      /** A handhold's length. */
      handhold: number;
      /** A strap's radius, a foot loop's width and its place outside the barrel. */
      strap: number;
      loop: number;
      clear: number;
    };
    harness: {
      /** A blinker's thickness. */
      blinker: number;
      /**
       * Where the neck strap leaves the collar on each side, a share of the
       * collar's facets from its end; it takes the facet nearest to it.
       */
      neckStrap: IAutoMovieModelDeclaration.IExpression<never>;
      /** The girth's ends round the barrel, degrees above its widest point. */
      girth: number;
      /** Radius of the bit's bar, over that of the metal rings. */
      bit: number;
      /** Radius of a tug, over that of the metal rings. */
      tug: number;
    };
    pack: {
      /** The breeching behind the buttocks. */
      breeching: number;
    };
  }

  /** The stock tack sizes; the sources of the read ones stand with them. */
  export const FITTINGS: Readonly<IFittings> = TACK_FITTINGS;

  /**
   * What an animal wears: any pieces beside one another, each with its own
   * measurements. It fits an equid and every other animal of the common
   * four-legged body, a camel or an ox as well as a pony.
   *
   * `saddle`, `sideSaddle`, `bareback` and `surcingle` each lay the site `seat`,
   * and `harness` and `pack` each lay a breeching, so an animal wears one of each
   * group.
   */
  export interface ITack {
    /** A riding saddle with two stirrups. */
    saddle?: ISaddle;
    /** A seat on both heads of a side saddle, with one stirrup. */
    sideSaddle?: ISideSaddle;
    /** The rider's seat on the bare back. */
    bareback?: IBareback;
    /** A vaulter's surcingle and pad. */
    surcingle?: IVault;
    reins?: IReins;
    lead?: ILead;
    /** The handful of mane that a rider holds. */
    mane?: IMane;
    /** What draws a cart. Its bridle has a bit of its own, which `reins` then hold. */
    harness?: IHarness;
    /** A cargo saddle with a load on each side. */
    pack?: IPack;
    /** The pieces' own sizes, each the one of `FITTINGS` where it is absent. */
    fittings?: { readonly [K in keyof IFittings]?: Partial<IFittings[K]> };
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Tack on an animal whose body has no place for a saddle of its own. */
  export interface IWornTack extends ITack {
    /** Centre of the saddle behind the shoulder joints, metres. */
    saddleBehind: number;
  }

  /**
   * The parts of tack that have a color of their own:
   *
   * - `saddle`, `sideSaddle`: the leather of each, with its stirrups' straps.
   * - `pillion`: the passenger's pad.
   * - `surcingle`, `vaultingPad`: a vaulter's girth with its handles, and the pad.
   * - `reins`, `lead`: the held straps and the rope.
   * - `mane`: the handful of hair.
   * - `harness`, `pack`: all straps and pads of each.
   * - `metal`: rings, bits and stirrup irons.
   */
  export type Colored =
    | "saddle"
    | "sideSaddle"
    | "pillion"
    | "surcingle"
    | "vaultingPad"
    | "reins"
    | "lead"
    | "mane"
    | "harness"
    | "pack"
    | "metal";

  /** The authored colors of tack whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TACK_COLORS;

  /** Two reins. */
  export interface IReins {
    /** Length of the run that each hand holds, metres. */
    grip: number;
    /** A rein's width, metres. */
    width: number;
    /**
     * Length of each rein from the end of its held run to the bit, metres. A rein
     * longer than its way hangs in a curve between hand and bit, without a
     * simulation. Absent, it is drawn taut. A rein with a `cord` does not read it.
     */
    length?: number;
    /**
     * One measured rein, for a picture in which it falls or swings free. With it each
     * rein is simulated as a limp cord that is fast to the bit and falls until a hand
     * takes it. Absent, it is drawn between the held run and the bit.
     */
    cord?: AutoMovieArchetypeQuadrupedLead.ICord;
  }

  /** The rope at the halter. */
  export interface ILead {
    /** Length of the run that the handler holds, metres. */
    grip: number;
    /**
     * Length of the rope from the end of its held run to the halter, metres. A rope
     * longer than its way hangs in a curve, without a simulation. Absent, it is drawn
     * taut. A lead with a `cord` does not read it.
     */
    length?: number;
    /**
     * The measured rope, for a picture in which it falls or swings free. With it the
     * lead is simulated as a limp cord that is fast to the halter's ring and falls
     * until a hand takes it. Absent, it is drawn between the held run and the halter.
     */
    cord?: AutoMovieArchetypeQuadrupedLead.ICord;
  }

  /** A seat along and across the bare back, metres. */
  export interface IBareback {
    seatSize: number;
    seatWidth: number;
  }

  /** A riding saddle, and what may be fitted to it. */
  export interface ISaddle extends IRiding {
    /** Width of the pommel's raised end, metres; that of the tree's `twist` when absent. */
    pommelWidth?: number;
    /** A passenger's pad behind the cantle. */
    pillion?: IPillion;
    /** A trick rider's holds. */
    trick?: ITrick;
  }

  /** A pad behind the saddle, metres. */
  export interface IPillion {
    depth: number;
    width: number;
    thick: number;
    /** From the saddle's cantle to the pad. */
    gap: number;
  }

  /** A trick rider's holds, metres. */
  export interface ITrick {
    /** The tall horn's height over the pommel. */
    horn: number;
    /** The foot straps' length. */
    strap: number;
    /** The hippodrome strap's height over the seat. */
    hippodrome: number;
  }

  /** A side saddle, metres. */
  export interface ISideSaddle extends IRiding {
    /** The fixed head's place to the animal's left of the spine. */
    near: number;
    /** The fixed head's height over the seat. */
    rise: number;
    seatWidth: number;
  }

  /** The drop is measured to the tread in the chosen riding configuration. */
  export interface IRiding {
    seatSize: number;
    saddleMass: number;
    stirrupWidth: number;
    stirrupDrop: number;
    /** Available lengthening and shortening from the measured drop. */
    letOut: number;
    takeUp: number;
    /** Outward swing limit in degrees. */
    swing: number;
    segments: number;
  }

  /** A rider holds this length of mane on the crest, with the given grip diameter. */
  export interface IMane {
    grip: number;
    run: number;
  }

  /** The blinker's station is a fraction along the cheekpiece from the poll. */
  export interface IHarness {
    breechingDrop: number;
    strap: number;
    pad: { width: number; thickness: number; length: number };
    terret: { x: number; rise: number };
    ring: number;
    blinker: { height: number; length: number; along: number };
    /** Facets of the collar, the girth and the breeching. */
    segments: number;
  }

  /** Full pad span across both sides and length along the spine. */
  export interface IPack {
    along: number;
    across: number;
    thickness: number;
    /** Mass carried by each pad including its share of the rigging. */
    padMass: number;
    strap: number;
    /** Facets of each pad down its flank, and of the cinch and the breeching. */
    segments: number;
    croupClearance: number;
  }

  export interface IVault {
    pad: { length: number; width: number; thick: number };
    handle: { rise: number; length: number };
    radius: number;
    segments: number;
    spread: number;
    ahead: number;
    seatSize: number;
  }

  /** An equid and what it wears. */
  export interface IParams extends IBody, AutoMovieArchetypeDetail.IOptions {
    /** The animal is bare when absent. */
    tack?: ITack;
  }

  /** Days from birth and the last day admitted by the age-specific preset. */
  export interface IGrowth {
    readonly age: number;
    readonly maximum: number;
  }

  /** Declare a measured equid under the selected equipment and optional age limits. */
  export function equid(
    family: string,
    params: IParams,
    seed?: number,
    growth?: IGrowth,
  ): IAutoMovieModelDeclaration<Affordance> {
    return createEquidArchetype(family, params, seed, growth);
  }

  /**
   * The joint and contact ids.
   *
   * Under every tack:
   *
   * - `AutoMovieArchetypeQuadrupedBody.Bone`: each bone's joint on the bone that
   *   carries it.
   * - `leftGroom`, `rightGroom`: each side of the barrel to brush, `+X`
   *   backward along the coat.
   * - `poll`: the top of the head a headstall crosses; `headgear`: the head's
   *   socket a halter's seat is laid on, `+Y` along the head.
   * - `saddle`: the top of the back, where a saddle's middle lies, `+Y` out of
   *   the back.
   * - `udder`: the mare's udder a foal suckles at, when supplied.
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
   *   `reverse` on the affordance). At rest each tread keeps its authored
   *   `stirrupDrop`.
   * - `leftRein`, `rightRein`: the reins where the hands hold them above the
   *   withers, each frame at the middle of the held run, which runs forward to
   *   the mouth. With a `cord` it lies on the cord and goes where that goes.
   * - `lead`: the middle of the lead rope's held run beside the head on the
   *   equid's left, running up to the halter; with a `cord` it lies on the cord.
   *   `leadRing`: the halter's ring, where the rope is fast.
   * - `hitch`: in harness, the middle between the tugs at the driving saddle,
   *   where a cart's shafts are held and its `coupling` is drawn from.
   * - `leftTug`, `rightTug`, `withers`, `buttock`: in harness, the points besides
   *   that a cart is made to: the barrel's side where a shaft lies in its tug, the
   *   top of the withers over the shoulder joints, where a yoke lies, and the
   *   hindmost point of the hindquarters. An animal's compiled model goes to the
   *   `animal` of a cart as it is.
   * - `leftDraft`, `rightDraft`: in harness, where a trace leaves the breast
   *   collar; `leftRing`, `rightRing`, `leftTerret`, `rightTerret`: the collar's
   *   ring and the saddle's terret that each driving line runs through.
   * - `leftBit`, `rightBit`: in harness and with reins, the bit's ring where a
   *   driving line or a rein is fast.
   * - `leftLoad`, `rightLoad`: under a pack saddle, the middle of each side's
   *   pad, facing out, where a load rests.
   * - `tie`: under a pack saddle, the pads' back on the spine, where a following
   *   animal's lead is made fast in a pack string.
   * - `fixedHead`, `leapingHead`: on a side saddle, the upper pommel the right
   *   thigh goes over and the lower one over the left thigh.
   * - `leftGrip`, `rightGrip`, `pad`: on a vaulting surcingle, its two
   *   handles and the back pad's top.
   * - `mane`: a handful of mane on the crest a rider grips.
   * - `pillion`: under a riding saddle with a pillion pad, the passenger's seat
   *   astride on the loins behind the cantle.
   * - `horn`, `leftHandhold`, `rightHandhold`, `leftStrap`, `rightStrap`,
   *   `hippodrome`: on a saddle with a trick rider's holds, its tall horn, the
   *   handholds on each side of the pommel, the foot straps on each side for
   *   the drags and the hippodrome strap across the seat a standing rider's
   *   feet go under.
   */
  export type Affordance =
    | AutoMovieArchetypeQuadrupedBody.Bone
    | "leftGroom"
    | "rightGroom"
    | "poll"
    | "headgear"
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
    | TackAffordance;

  /** The ids that tack adds to the animal that wears it, each described on `Affordance`. */
  export type TackAffordance =
    | "saddle"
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
    | "leadRing"
    | "hitch"
    | "leftTug"
    | "rightTug"
    | "withers"
    | "buttock"
    | "leftLoad"
    | "rightLoad"
    | "tie"
    | "fixedHead"
    | "leapingHead"
    | "leftGrip"
    | "rightGrip"
    | "pad"
    | "mane"
    | "pillion"
    | "horn"
    | "leftHandhold"
    | "rightHandhold"
    | "leftStrap"
    | "rightStrap"
    | "hippodrome";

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
   * Warmblood cohort means: withers
   * 172 cm, heart girth 204 cm and body weight 640 kg, weighed on a scale
   * (Jensen et al. 2019, Acta Vet Scand 61, Table 2, 38 adult warmbloods,
   * https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6933663/fullTextXML).
   */
  export const JENSEN: Readonly<IMeans> = HORSE_JENSEN_MEANS;

  /** Reference cohort used for scaling. Lengths are in metres and mass in kilograms. */
  export interface IReference {
    readonly withersHeight: number;
    readonly girth: number;
    readonly mass: number;
  }

  /** What an author may state of an equid that is one part. */
  export interface IPartParams
    extends AutoMovieArchetypeQuadrupedBody.IAnimalPartParams {
    /** This animal's own proportions, each over the horse's. */
    readonly body?: Readonly<Partial<IBody["body"]>>;

    /** Metres; their share of the height in `body` when absent. */
    readonly earLength?: PartMeasure;

    /** Where another equid aims at the body, over {@link AIMS}. */
    readonly aims?: Readonly<Partial<IAims>>;

    /** A nursing mare's udder: its share along the trunk and its drop under it in metres. */
    readonly udder?: Readonly<NonNullable<IBody["udder"]>>;
  }

  /**
   * Declare an equid as one part that stands on its `base`, a warmblood where its author
   * states nothing else.
   *
   * Its controls and sites have the ids of {@link Affordance}, with those of the tack it wears.
   * A bone that also turns aside or about itself has the controls `<bone>Abduction` and
   * `<bone>Twist` beside its own. The tack is drawn on the body and only a saddle and the pads
   * of a pack weigh. A part has no rope, so the reins and the lead are their held runs and
   * their rings, and what lies between is staged.
   */
  export function part(params?: IPartParams, reference?: IReference): IAutoMoviePartAssembly {
    return declareEquidPart(params, reference);
  }
}
