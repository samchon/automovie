import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { EQUINE_AIMS } from "../../../internal/equine-equipment/EQUINE_AIMS";
import { EQUINE_FITTINGS } from "../../../internal/equine-equipment/EQUINE_FITTINGS";
import { createEquidArchetype } from "../../../internal/equine-equipment/createEquidArchetype";
import { HORSE_JENSEN_MEANS } from "../../../internal/quadruped-anatomy/HORSE_JENSEN_MEANS";
import type { AutoMovieArchetypeQuadrupedBody } from "../domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedLead } from "../domestic/AutoMovieArchetypeQuadrupedLead";

/** Equids face +Z with their left on +X. Lengths are metres and masses kilograms. */
export namespace AutoMovieArchetypeEquine {
  /** Body proportions belong to this specimen, including its distal limbs and ears. */
  export interface IBody {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /** The compiler distributes the residual mass after weighing the tack. */
    body: Omit<AutoMovieArchetypeQuadrupedBody.IBody, "mass"> & { mass?: never };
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
    /** The tack's own sizes, each the one of `FITTINGS` where it is absent. */
    fittings?: { readonly [K in keyof IFittings]?: Partial<IFittings[K]> };
    /** Where another equid aims at the body, each the one of `AIMS` where it is absent. */
    aims?: Partial<IAims>;
  }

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
  export const AIMS: Readonly<IAims> = EQUINE_AIMS;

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
      neckStrap: number;
      /** The girth's ends round the barrel, degrees above its widest point. */
      girth: number;
    };
    pack: {
      /** The breeching behind the buttocks. */
      breeching: number;
    };
  }

  /** The stock tack sizes; the sources of the read ones stand with them. */
  export const FITTINGS: Readonly<IFittings> = EQUINE_FITTINGS;

  /** Lead and rein lengths refer to the runs held by the handler. */
  export interface IBridle extends ILead {
    reinGrip: number;
    reinWidth: number;
    /**
     * One measured rein. With it each rein is a limp cord that is fast to the bit
     * and falls until a hand takes it. Absent, it is drawn taut to the held run.
     */
    reinCord?: AutoMovieArchetypeQuadrupedLead.ICord;
  }

  /** The rope at the halter. */
  export interface ILead {
    leadGrip: number;
    /**
     * The measured rope. With it the lead is a limp cord that is fast to the
     * halter's ring and falls until a hand takes it. Absent, it is drawn taut to
     * the held run.
     */
    leadCord?: AutoMovieArchetypeQuadrupedLead.ICord;
  }

  /** The drop is measured to the tread in the chosen riding configuration. */
  export interface IRiding extends IBridle {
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
    maneGrip: number;
    maneRun: number;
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
  export interface IPack extends ILead {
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

  /** Only the selected equipment needs measurements. */
  export type IParams = IBody & (
    | { tack: "bare" }
    | ({ tack: "bareback"; seatSize: number; seatWidth: number } & IBridle)
    | ({ tack: "saddle" } & IRiding & IMane)
    | ({ tack: "both" } & IRiding & IMane & IHarness)
    | ({ tack: "harness" } & IHarness)
    | ({ tack: "pack" } & IPack)
    | ({ tack: "double"; seatWidth: number; pillion: { depth: number; thick: number; gap: number } } & IRiding & IMane)
    | ({ tack: "trick"; seatWidth: number; trick: { horn: number; strap: number; hippodrome: number } } & IRiding & IMane)
    | ({ tack: "sidesaddle"; near: number; rise: number; seatWidth: number } & IRiding)
    | ({ tack: "surcingle" } & IVault)
  );

  export type Tack = IParams["tack"];

  /** Declare a measured equid under the selected equipment. */
  export function equid(
    family: string,
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance> {
    return createEquidArchetype(family, params, seed);
  }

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
   *   the mouth. With `reinCord` it lies on the cord and goes where that goes.
   * - `lead`: the middle of the lead rope's held run beside the head on the
   *   equid's left, running up to the halter; with `leadCord` it lies on the cord.
   *   `leadRing`: the halter's ring, where the rope is fast.
   * - `hitch`: in harness, the middle between the tugs at the driving saddle,
   *   where a cart's shafts are held and its `coupling` is drawn from.
   * - `leftDraft`, `rightDraft`: in harness, where a trace leaves the breast
   *   collar; `leftRing`, `rightRing`, `leftTerret`, `rightTerret`: the collar's
   *   ring and the saddle's terret that each driving line runs through.
   * - `leftBit`, `rightBit`: in harness and under a bridle, the bit's ring where a
   *   driving line or a rein is fast.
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
   * Riding, bareback, side and pack configurations include the lead.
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
    | "leadRing"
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
}
