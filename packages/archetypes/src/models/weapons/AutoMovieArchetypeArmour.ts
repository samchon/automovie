import type {
  AutoMovieModelUnit,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
  IAutoMovieModelYieldSheet,
  IAutoMovieTransform,
} from "@automovie/interface";

import { ARMOUR_BANDS } from "../../internal/costume-fittings/ARMOUR_BANDS";
import { ARMOUR_BUILD } from "../../internal/costume-fittings/ARMOUR_BUILD";
import { ARMOUR_COLORS } from "../../internal/costume-fittings/ARMOUR_COLORS";
import { ARMOUR_KINDS } from "../../internal/costume-fittings/ARMOUR_KINDS";
import { ARMOUR_MODELS } from "../../internal/costume-fittings/ARMOUR_MODELS";
import { ARMOUR_UNITS } from "../../internal/costume-fittings/ARMOUR_UNITS";
import { GAUNTLET_FINGER_BONES } from "../../internal/costume-fittings/GAUNTLET_FINGER_BONES";
import { boneArmourArchetype } from "../../internal/costume-fittings/boneArmourArchetype";
import { createWornArmour } from "../../internal/costume-fittings/createWornArmour";
import { declareWornArmour } from "../../internal/costume-fittings/declareWornArmour";
import { AutoMovieArchetypeCostumeCuirass } from "./AutoMovieArchetypeCostumeCuirass";
import { AutoMovieArchetypeCostumeGauntlet } from "./AutoMovieArchetypeCostumeGauntlet";
import { AutoMovieArchetypeCostumeGreave } from "./AutoMovieArchetypeCostumeGreave";
import { AutoMovieArchetypeCostumeHelmet } from "./AutoMovieArchetypeCostumeHelmet";
import { AutoMovieArchetypeCostumeMail } from "./AutoMovieArchetypeCostumeMail";
import { AutoMovieArchetypeCostumeVambrace } from "./AutoMovieArchetypeCostumeVambrace";

/** Creates catalogue armour pieces, or pieces fitted to a wearer's measures. */
export namespace AutoMovieArchetypeArmour {
  /**
   * The piece of armour, which selects its shell, its catalogue models and the
   * body measurements it fits: an `openHelmet`, a `closedHelmet`, a
   * `brimmedHelmet`, a `cuirass`, a `mail` shirt, a `gauntlet`, a `vambrace`
   * (forearm) or a `greave` (lower leg).
   */
  export type Kind =
    | "openHelmet"
    | "closedHelmet"
    | "brimmedHelmet"
    | "cuirass"
    | "mail"
    | "gauntlet"
    | "vambrace"
    | "greave";

  /**
   * What a piece is made as. A named kind states it, and an author states it for a
   * piece that has no name here, such as a cuisse on the `upperLeg`.
   */
  export type IForm = IHeadForm | ITrunkForm | ILimbForm;

  /** A shell round the head. */
  export interface IHeadForm {
    /** A `dome` closed down past its middle, or a bowl with a brim round it. */
    shell: "dome" | "brimmed";
  }

  /** A front and a back over the shoulders. */
  export interface ITrunkForm {
    shell: "trunk";

    /**
     * What the wall is of. `plate` has a stated thickness and opens at one side.
     * `mail` has the thickness of its mass as one sheet, does not open, and is
     * measured across its sleeves.
     */
    wall: "plate" | "mail";
  }

  /** A piece closed round one segment of a limb. */
  export interface ILimbForm {
    shell: "limb";

    /** The segment; on the `hand`, a cuff with a back, a mitten and a thumb. */
    segment: Segment;
  }

  /** The segments a limb piece covers. */
  export type Segment = "hand" | "lowerArm" | "upperArm" | "lowerLeg" | "upperLeg";

  /**
   * The affordance ids.
   *
   * - `wear`: the centre of the body part the piece covers, `+Y` up the segment,
   *   where it rides its bone.
   * - `visor`: raises the visor of sallet 25388 or close-helmet 26508.
   * - `open`: swings a cuirass's breast from its left side, or the back half of a
   *   limb piece from the limb's outer side.
   * - `fingers`, `thumb`: bend a gauntlet's mitten at the knuckles and its thumb
   *   at the root toward the palm.
   * - `frontYoke`, `backYoke`: the lower edges of what rests on the shoulders of a
   *   mail shirt, from which the rest hangs.
   */
  export type Affordance =
    | "wear"
    | "visor"
    | "open"
    | "fingers"
    | "thumb"
    | "frontYoke"
    | "backYoke";

  /** What the museum records do not give of a piece's build. */
  export interface IBuild {
    /**
     * Turn of one flat face of a round shell, degrees, a divisor of 90. A smaller
     * one draws the shell rounder.
     */
    facet: number;

    /** Angle of a domed helmet's rim from straight down at its centre, degrees. */
    rim: number;

    /** Latitude where a domed helmet's `upper` course ends, degrees. */
    brow: number;

    /**
     * The openings and visor of a domed helmet. When absent they are those of its
     * model, and a dome of the author's own form is closed all round.
     */
    cover?: ICover;

    /** Radius of an unfitted brimmed helmet's crown, of the brim's breadth. */
    crown: number;

    /** Density of a fitted helmet's lining over its plate's. */
    lining: number;

    /** How a visor hangs. */
    visor: IVisor;

    /** The openings of a cuirass or a mail shirt. */
    torso: ITorso;

    /**
     * The cloth of mail that is to be simulated below the arm openings, for a
     * picture in which its folds are seen. Absent, the shirt keeps its form and
     * moves with the trunk. No source for the cloth of mail was read. An
     * estimate from the play of linked rings is a `bending` of 0.01 and a
     * `shear` of 70.
     */
    mail?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The lengths and bends of a gauntlet. */
    hand: IHand;

    /** How far `open` swings a cuirass's breast and a limb piece's back, degrees. */
    opening: Readonly<Record<"cuirass" | "limb", number>>;
  }

  /** What of the head a domed helmet covers below its bowl. */
  export interface ICover {
    /** Round the head at the eyes, from `+X` toward the front; `null` for all. */
    upper: IAutoMovieModelShapeTube.IArc | null;

    /** Round the head at the mouth, stated the same way. */
    lower: IAutoMovieModelShapeTube.IArc | null;

    /** Latitudes of the visor's plate, both below zero; no visor when absent. */
    visor?: IAutoMovieModelShapeTube.IArc;
  }

  /** A visor on a pin at each temple. */
  export interface IVisor {
    /**
     * Its size over the shell's, above 1. The temples of an unfitted helmet take
     * the recorded width; on a fitted one the visor stands outside it.
     */
    proud: number;

    /** Half the breadth of each temple plate, degrees, a divisor of 90. */
    temple: number;

    /** Radius of a pin, metres. */
    pin: number;

    /** How far it is raised, degrees. */
    lift: number;
  }

  /** The openings of a trunk piece, as shares of its size. */
  export interface ITorso {
    /** Breadth of the neck opening. */
    neck: number;

    /** Height of the neck opening. */
    shoulder: number;

    /** Height of the arm openings; on a mail shirt more than that of the neck. */
    arm: number;

    /** A mail shirt's trunk, of its recorded width with the sleeves. */
    spread: number;
  }

  /** A gauntlet's lengths, as shares of its own, and its bends. */
  export interface IHand {
    /** The cuff, of the height. */
    cuff: number;

    /** The cuff and the back of the hand together, of the height. */
    palm: number;

    /** The back of the hand, of the depth; the thumb takes the rest. */
    depth: number;

    /** The thumb, of the height. */
    thumb: number;

    /** Bend of the fingers toward the palm, degrees. */
    fingerBend: number;

    /** Bend of the thumb toward the palm, degrees. */
    thumbBend: number;
  }

  /**
   * The piece's dimensions, metres unless stated.
   *
   * - `height`, `width`, `depth`: the read piece's, as its record measures it; a
   *   mail shirt's height is its length.
   * - `thickness`: the plate's normal gauge; a minimum on unfitted elliptical
   *   walls.
   * - `pad`: a helmet's padding inside its plate.
   * - `mass`: kilograms.
   *
   * The names of `measure` hold what was read of the wearer. The rest follow
   * from these: a helmet's `shellRadius` and `crownRadius`, the angle and depth
   * of its rim below its middle (`rimAngle` in degrees, `rimDrop`), and the
   * width of a mail shirt laid flat (`sheetWidth`).
   */
  export type Dimension =
    | "height"
    | "width"
    | "depth"
    | "thickness"
    | "pad"
    | "mass"
    | "headRadius"
    | "shellRadius"
    | "crownRadius"
    | "rimAngle"
    | "rimDrop"
    | "chestBreadth"
    | "chestDepth"
    | "shoulderHeight"
    | "waistHeight"
    | "forearmRadius"
    | "forearm"
    | "hand"
    | "upperArmRadius"
    | "upperArm"
    | "thighRadius"
    | "thigh"
    | "shankRadius"
    | "shank"
    | "sheetWidth";

  /**
   * The parts that have a color of their own:
   *
   * - `plate`: the plate of any piece.
   * - `mail`: a mail shirt.
   * - `padding`: a fitted helmet's lining.
   */
  export type Colored =
    | "plate"
    | "mail"
    | "padding";

  /** The authored colors of a piece whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = ARMOUR_COLORS;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** The open helmets, by Metropolitan Museum object ID. */
    openHelmet: keyof typeof ARMOUR_MODELS.openHelmet;

    /** The closed helmets, by Metropolitan Museum object ID. */
    closedHelmet: keyof typeof ARMOUR_MODELS.closedHelmet;

    /** The brimmed helmets, by Metropolitan Museum object ID. */
    brimmedHelmet: keyof typeof ARMOUR_MODELS.brimmedHelmet;

    /** The cuirasses, by Metropolitan Museum object ID. */
    cuirass: keyof typeof ARMOUR_MODELS.cuirass;

    /** The mail pieces, by Metropolitan Museum object ID. */
    mail: keyof typeof ARMOUR_MODELS.mail;

    /** The gauntlets, by Metropolitan Museum object ID. */
    gauntlet: keyof typeof ARMOUR_MODELS.gauntlet;

    /** The vambraces, by Metropolitan Museum object ID. */
    vambrace: keyof typeof ARMOUR_MODELS.vambrace;

    /** The greaves, by Metropolitan Museum object ID. */
    greave: keyof typeof ARMOUR_MODELS.greave;
  }

  /** Identifies a catalogue piece by its Metropolitan Museum object ID. */
  export type Model = IKindModels[Kind];

  /**
   * Selects a piece by its kind or by its form, its optional fit, and fixed
   * dimensions for its profile.
   */
  export type IParams =
    | {
        [K in Kind]: K extends LimbKind
          ? IKindParams<K> & ILimbWear
          : IKindParams<K>;
      }[Kind]
    | IFormParams<IHeadForm | ITrunkForm>
    | (IFormParams<ILimbForm> & ILimbWear);

  /** The kinds that cover one of two limbs. */
  export type LimbKind = "gauntlet" | "vambrace" | "greave";

  /** A limb piece lies unworn, or states the side of the limb it is worn on. */
  export type ILimbWear =
    | { wearer?: undefined; side?: "left" | "right" }
    | {
        wearer: IAutoMovieCompilerReference<"human">;
        side: "left" | "right";
      };

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends IPieceParams {
    /** The silhouette and body segment to cover. */
    kind: K;
    form?: undefined;

    /**
     * Choose the record explicitly or supply a seed.
     */
    model?: IKindModels[K];
  }

  /**
   * A piece of the author's own form. No record stands behind it, so its author
   * states its mass and every size that the wearer does not give.
   */
  export interface IFormParams<F extends IForm> extends IPieceParams {
    kind?: undefined;
    model?: undefined;

    /** What the piece is made as. */
    form: F;
  }

  /** What any piece states. */
  export interface IPieceParams extends Partial<
    Record<"height" | "width" | "depth" | "mass" | "pad" | "thickness", number>
  > {
    location?: IAutoMovieCompilerLocation;

    /** Attach to a named wearer, with the shell centre expressed in bone space. */
    wearer?: IAutoMovieCompilerReference<"human">;
    frame?: IAutoMovieTransform;
    /** The limb a limb piece is worn on; required with `wearer`. */
    side?: "left" | "right";

    /** Measured glancing threshold for the stated plate and projectile, degrees. */
    glance?: number;

    /**
     * Measurements in metres used by the selected profile. Leave this unset for
     * the catalogue envelope. Supply finite positive values for the
     * measurements the profile reads. A cuirass needs shoulders above waist.
     * Mail adds its equivalent wall outside the fitted torso. A gauntlet uses
     * the forearm radius for its cuff.
     */
    measure?: Partial<IAutoMovieBodyMeasure>;

    /** What the piece is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Scene model ID. Defaults to `armour`. */
    id?: string;
  }

  /** A part of a gauntlet that moves with the wearer's fingers. */
  export type FingerPart = "fingers" | "fingertips" | "thumb" | "thumb-tip";

  /**
   * A finger bone a part of a gauntlet rides, on the piece's side: the mitten's
   * fingers, which close together, on the middle finger's proximal phalanx, its
   * thumb on the thumb's.
   */
  export type SegmentBone = "MiddleProximal" | "ThumbProximal";

  /**
   * Creates a catalogue or fitted armour piece on a `wear` socket.
   *
   * The face, neck, arm, hem and limb openings stay open. An unfitted piece has
   * the height, width, depth and mass of its museum record. A fitted one lies
   * outside the body's measures by its plate, and a helmet also by its
   * authored pad, and its drawn height, width and depth are those it was
   * fitted to, without a visor, which stands outside them. A fitted helmet's
   * padding is drawn under its bowl. No strap is drawn. Unfitted elliptical walls keep the plate's thickness as their
   * least gauge, which claims no uniform historical plate. The share of each
   * opening tells the kinds apart and is calibrated to no artifact.
   *
   * - A mail shirt covers the torso only and has no sleeves. It rests on the
   *   shoulders and keeps its form below the arm openings, unless `build.mail` states
   *   its cloth. Its wall is the solid steel sheet of its recorded mass, not a
   *   measure of wire, weave or historical alloy.
   * - The back, mitten fingers and thumb of a gauntlet are coarse envelopes, not
   *   a measured hand. The fingers part from the back at ANSUR II's palm share
   *   of the hand's length, and the thumb is on the `+Z` side, as a hand lies
   *   at rest. A piece without a `side` is made for the left.
   * - Armet 23232 keeps its missing visor, and arm defense 35850 leaves out its
   *   separate elbow reinforce.
   *
   * Each piece rides one bone (`bone`), `+Y` up the segment and `+Z` to the
   * front, except the finger parts of a gauntlet (`FINGERS`).
   *
   * @param params The kind, the read piece, the body's measure, and any
   *   dimension the author fixes.
   * @param seed Select a museum record and any free breastplate gauge.
   * @returns A model declaration with a wear socket.
   */
  export function create(
    params: AutoMovieArchetypeArmour.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return params.form === undefined
      ? createWornArmour(params.kind, params, seed)
      : declareWornArmour(params.form, params, {}, seed);
  }

  /** Resolves the kind-specific public factory when its key is read. */
  export const PRODUCERS = {
    get openHelmet(): (
      params: AutoMovieArchetypeCostumeHelmet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeHelmet.Affordance,
      AutoMovieArchetypeCostumeHelmet.Dimension
    > {
      return AutoMovieArchetypeCostumeHelmet.create;
    },
    get closedHelmet(): (
      params: AutoMovieArchetypeCostumeHelmet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeHelmet.Affordance,
      AutoMovieArchetypeCostumeHelmet.Dimension
    > {
      return AutoMovieArchetypeCostumeHelmet.create;
    },
    get brimmedHelmet(): (
      params: AutoMovieArchetypeCostumeHelmet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeHelmet.Affordance,
      AutoMovieArchetypeCostumeHelmet.Dimension
    > {
      return AutoMovieArchetypeCostumeHelmet.create;
    },
    get cuirass(): (
      params: AutoMovieArchetypeCostumeCuirass.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeCuirass.Affordance,
      AutoMovieArchetypeCostumeCuirass.Dimension
    > {
      return AutoMovieArchetypeCostumeCuirass.create;
    },
    get mail(): (
      params: AutoMovieArchetypeCostumeMail.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeMail.Affordance,
      AutoMovieArchetypeCostumeMail.Dimension
    > {
      return AutoMovieArchetypeCostumeMail.create;
    },
    get gauntlet(): (
      params: AutoMovieArchetypeCostumeGauntlet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeGauntlet.Affordance,
      AutoMovieArchetypeCostumeGauntlet.Dimension
    > {
      return AutoMovieArchetypeCostumeGauntlet.create;
    },
    get vambrace(): (
      params: AutoMovieArchetypeCostumeVambrace.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeVambrace.Affordance,
      AutoMovieArchetypeCostumeVambrace.Dimension
    > {
      return AutoMovieArchetypeCostumeVambrace.create;
    },
    get greave(): (
      params: AutoMovieArchetypeCostumeGreave.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCostumeGreave.Affordance,
      AutoMovieArchetypeCostumeGreave.Dimension
    > {
      return AutoMovieArchetypeCostumeGreave.create;
    },
  } satisfies Readonly<Record<Kind, unknown>>;

  /** What `build` changes. All of it is an estimate but the palm's share. */
  export const BUILD: Readonly<IBuild> = ARMOUR_BUILD;

  /** Lists the kind IDs accepted by `create`, for runtime selection. */
  export const KINDS: readonly Kind[] = ARMOUR_KINDS;

  /**
   * The finger bone each moving part of a gauntlet rides when worn. The cuff
   * and the back of the hand ride the hand itself.
   */
  export const FINGERS: Readonly<Record<FingerPart, SegmentBone>> =
    GAUNTLET_FINGER_BONES;

  /** Uses metres for lengths and kilograms for mass in bands and records. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ARMOUR_UNITS;

  /**
   * Each kind's read pieces whole, as the Metropolitan
   * Museum's records give them (H, W, D, Wt.;
   * https://collectionapi.metmuseum.org/public/collection/v1/objects/{id}):
   *
   * - Open helmets: sallets 26453 (24.1, 28.6, 33.7 cm, 2984 g) and 25388 (26.7,
   *   23.5, 39.37 cm, 2769 g);
   * - Closed helmets: armet 23232 (29.2, 21.6, 28.6 cm, 2749 g) and close-helmet
   *   26508 (29.8, 22.2, 33.7 cm, 2656 g);
   * - Brimmed helmets: cabassets 26512 (27, 23.81, 34.3 cm, 1449 g) and 21972
   *   (25.4, 23.2, 33.5 cm, 1701 g);
   * - Cuirasses: 22359, breast and back 35.6 and 36.2 cm high, 30.5 cm wide, 4536
   *   g, its depth supplied by the author; 23084's breastplate 37.5 x
   *   37.5 x 19.5 cm, 3112 g, with its backplate's 2340 g;
   * - Mail shirts: 34324 (91.5 cm long, 143 cm wide, 9071.9 g), 22415 (84, 132,
   *   9869 g), 633538 (86.4, 144.8, 7520.6 g) and 27635 (81, 137, 5562 g),
   *   their depth supplied by the author or wearer;
   * - Gauntlets: 23255 (29.4, 14.6, 15.9 cm, 793.8 g), 23256 (21, 12.7, 12.4 cm,
   *   300.5 g), 23199 (26.7, 12.7, 11.1 cm, 581.2 g);
   * - Vambraces: 24896 (21, 11.4, 8.9 cm, 351 g) and 35850 (46.1, 16.8, 13.2 cm,
   *   1089 g);
   * - Greaves: 22970 (35.3, 12.7, 11.4 cm, 669 g) and 22276 (38.3, 11.7, 14.3 cm,
   *   854 g).
   */
  export const MODELS: Readonly<{
    [K in Kind]: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = ARMOUR_MODELS;

  /** Only the breastplate carries a measured thickness band. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = ARMOUR_BANDS;

  /**
   * Names the bone a kind covers.
   *
   * A limb piece states its side, here as in `create`. The other kinds have none.
   *
   * @param kind The piece.
   * @param side The limb a gauntlet, vambrace or greave is worn on.
   * @returns The covered bone.
   */
  export function bone(
    ...piece:
      | [kind: LimbKind, side: "left" | "right"]
      | [kind: Exclude<Kind, LimbKind>]
  ): string {
    return boneArmourArchetype(...piece);
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
