import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";

import { createEquidArchetype } from "../../../internal/equine-equipment/createEquidArchetype";
import { HORSE_JENSEN_MEANS } from "../../../internal/quadruped-anatomy/HORSE_JENSEN_MEANS";
import type { AutoMovieArchetypeQuadrupedBody } from "../domestic/AutoMovieArchetypeQuadrupedBody";

/** Equids face +Z with their left on +X. Lengths are metres and masses kilograms. */
export namespace AutoMovieArchetypeEquine {
  /** Body proportions belong to this specimen, including its distal limbs and ears. */
  export interface IBody {
    location: IAutoMovieCompilerLocation;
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
    /** Stride time in standard deviations from the cohort mean. */
    tempo?: number;
  }

  /** Lead and rein lengths refer to the runs held by the handler. */
  export interface IBridle {
    leadGrip: number;
    reinGrip: number;
    reinWidth: number;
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
    /** Multiple of three for the two collar strap stations. */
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
    /** Even subdivision count so the pad has a central edge. */
    segments: number;
    croupClearance: number;
    leadGrip: number;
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
