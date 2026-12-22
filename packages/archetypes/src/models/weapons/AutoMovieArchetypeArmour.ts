import type {
  AutoMovieHumanoidBone,
  AutoMovieModelUnit,
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieTransform,
} from "@automovie/interface";

import { ARMOUR_BANDS } from "../../internal/costume-fittings/ARMOUR_BANDS";
import { ARMOUR_KINDS } from "../../internal/costume-fittings/ARMOUR_KINDS";
import { ARMOUR_MODELS } from "../../internal/costume-fittings/ARMOUR_MODELS";
import { ARMOUR_UNITS } from "../../internal/costume-fittings/ARMOUR_UNITS";
import { GAUNTLET_FINGER_BONES } from "../../internal/costume-fittings/GAUNTLET_FINGER_BONES";
import { boneArmourArchetype } from "../../internal/costume-fittings/boneArmourArchetype";
import { createWornArmour } from "../../internal/costume-fittings/createWornArmour";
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
   * The affordance id: `wear`, the centre of the body part the piece covers,
   * `+Y` up the segment, where it rides its bone.
   */
  export type Affordance = "wear";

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
    | "shankRadius"
    | "shank"
    | "sheetWidth";

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** The open helmets, by Metropolitan Museum object ID. */
    openHelmet: "met26453" | "met25388";

    /** The closed helmets, by Metropolitan Museum object ID. */
    closedHelmet: "met23232" | "met26508";

    /** The brimmed helmets, by Metropolitan Museum object ID. */
    brimmedHelmet: "met26512" | "met21972";

    /** The cuirasses, by Metropolitan Museum object ID. */
    cuirass: "met22359" | "met23084";

    /** The mail pieces, by Metropolitan Museum object ID. */
    mail: "met34324" | "met22415" | "met633538" | "met27635";

    /** The gauntlets, by Metropolitan Museum object ID. */
    gauntlet: "met23255" | "met23256" | "met23199";

    /** The vambraces, by Metropolitan Museum object ID. */
    vambrace: "met24896" | "met35850";

    /** The greaves, by Metropolitan Museum object ID. */
    greave: "met22970" | "met22276";
  }

  /** Identifies a catalogue piece by its Metropolitan Museum object ID. */
  export type Model = IKindModels[Kind];

  /** Selects a piece, its optional fit, and fixed dimensions for its profile. */
  export type IParams = {
    [K in Kind]: K extends LimbKind
      ? IKindParams<K> & ILimbWear
      : IKindParams<K>;
  }[Kind];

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
  export interface IKindParams<K extends Kind> extends Partial<
    Record<"height" | "width" | "depth" | "mass" | "pad" | "thickness", number>
  > {
    /** The silhouette and body segment to cover. */
    kind: K;
    location: IAutoMovieCompilerLocation;

    /** Attach to a named wearer, with the shell centre expressed in bone space. */
    wearer?: IAutoMovieCompilerReference<"human">;
    frame?: IAutoMovieTransform;
    /** The limb a gauntlet, vambrace or greave is worn on; required with `wearer`. */
    side?: "left" | "right";

    /** Measured glancing threshold for the stated plate and projectile, degrees. */
    glance?: number;

    /**
     * Choose the record explicitly or supply a seed.
     */
    model?: IKindModels[K];

    /**
     * Measurements in metres used by the selected profile. Leave this unset for
     * the catalogue envelope. Supply finite positive values for the
     * measurements the profile reads. A cuirass needs shoulders above waist.
     * Mail adds its equivalent wall outside the fitted torso. A gauntlet uses
     * the forearm radius for its cuff.
     */
    measure?: Partial<IAutoMovieBodyMeasure>;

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
   * Creates a catalogue or fitted armour piece with a single `wear` socket.
   *
   * The face, neck, arm, hem and limb openings stay open. An unfitted piece has
   * the height, width, depth and mass of its museum record. A fitted one lies
   * outside the body's measures by its plate, and a helmet also by its
   * authored pad, and its drawn height, width and depth are those it was
   * fitted to. Unfitted elliptical walls keep the plate's thickness as their
   * least gauge, which claims no uniform historical plate. The share of each
   * opening tells the kinds apart and is calibrated to no artifact.
   *
   * - A mail shirt covers the torso only, since one rigid shell on the chest
   *   cannot move sleeves with the arms. Its wall is the solid steel sheet of
   *   its recorded mass, not a measure of wire, weave or historical alloy.
   * - The back, mitten fingers and thumb of a gauntlet are coarse envelopes, not
   *   a measured hand. The fingers part from the back at ANSUR II's palm share
   *   of the hand's length, and the thumb is on the `+Z` side, as a hand lies
   *   at rest.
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
    return createWornArmour(params.kind, params, seed);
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
   * Each kind's read pieces whole, the default first, as the Metropolitan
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
   * `create` never assumes a side: a worn limb piece must state its own.
   *
   * @param kind The piece.
   * @param side The limb of a gauntlet, vambrace or greave, `left` when absent;
   *   other kinds ignore it.
   * @returns The covered bone.
   */
  export function bone(
    kind: Kind,
    side: "left" | "right" = "left",
  ): AutoMovieHumanoidBone {
    return boneArmourArchetype(kind, side);
  }
}
