import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { MICROPHONE_BANDS } from "../../internal/instrument-construction/MICROPHONE_BANDS";
import { MICROPHONE_UNITS } from "../../internal/instrument-construction/MICROPHONE_UNITS";
import { createMicrophoneArchetype } from "../../internal/instrument-construction/createMicrophoneArchetype";
import { declareDeskStandPart } from "../../internal/microphone-forms/declareDeskStandPart";
import { declareHandheldPart } from "../../internal/microphone-forms/declareHandheldPart";
import { declareLavalierPart } from "../../internal/microphone-forms/declareLavalierPart";
import { declareStandPart } from "../../internal/microphone-forms/declareStandPart";
import { MICROPHONE_BUILDS } from "../../internal/microphone/MICROPHONE_BUILDS";
import { MICROPHONE_COLORS } from "../../internal/microphone/MICROPHONE_COLORS";
import { MICROPHONE_DRESS } from "../../internal/microphone/MICROPHONE_DRESS";
import { MICROPHONE_PARTS } from "../../internal/microphone/MICROPHONE_PARTS";
import { MICROPHONE_REFERENCE } from "../../internal/microphone/MICROPHONE_REFERENCE";
import { STAND_REFERENCES } from "../../internal/microphone/STAND_REFERENCES";
import { drawMicrophone } from "../../internal/microphone/drawMicrophone";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a microphone, or a stand that holds one. */
export namespace AutoMovieArchetypeMicrophone {
  /**
   * A microphone, or a stand that holds one.
   *
   * A handheld microphone lies along `+X`, its tail at the origin and its
   * grille's tip toward `+X`: `grip` is its handle, held round, and `head` the
   * grille's tip, the working point whose `+Y` runs along the microphone toward
   * the mouth it is sung into.
   *
   * A boom stand stands on its tripod at the origin, its boom reaching out
   * along `+Z` toward whoever sings at it: `height` is the upright's top, a
   * slider whose travel raises the upper tube, the boom and the clip from the
   * stand's lowest height to its highest; `tilt` the clamp there, which raises
   * the boom and by the same angle lowers it; `shaftGrip` the lower tube a hand
   * carries the stand by; `mount` the socket at the boom's tip where a
   * microphone's adapter seats. One leg stands under the boom. `heightClutch`
   * and `tiltKnob` hold the height and the tilt until they are turned.
   *
   * A straight stand is the same without a boom, on a round base: its `mount`
   * stands on the upright and rises with `height`. Either stand takes the other's
   * top or foot, where its author states both.
   *
   * A lavalier's `jaw` turns the back jaw on its spring until its lever meets the
   * front jaw. A desk stand's `muteButton` sinks into its base.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The compiler seed for unresolved measured dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeMicrophone.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMicrophone.Affordance,
    AutoMovieArchetypeMicrophone.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createMicrophoneArchetype(own, seed),
      detail,
      MICROPHONE_DRESS[own.kind],
      () => drawMicrophone(own.kind),
    );
  }

  /**
   * A microphone or a stand as a composable part, at the sizes of {@link PART_REFERENCE} where the
   * author states no other.
   *
   * It lies and stands as {@link create} lays it, and its places and its controls have the names of
   * {@link Affordance}. `height`, `heightClutch`, `tilt`, `tiltKnob`, `jaw` and `muteButton` are
   * controls, the lengths in metres and the turns in degrees. The clutch and the knob free what
   * they hold only at the end of their turn. A desk stand's `neck` counts the turn of one link of
   * its gooseneck, and the others follow. A lavalier also shows the `lever` that opens its jaw and
   * the free `cableEnd`. It requires measured `cable` properties for the cord fixed to the capsule.
   * The reference mass holds for the reference sizes and
   * form, and any other one weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    switch (params.kind) {
      case "handheld":
        return declareHandheldPart(params, PART_REFERENCE.handheld);
      case "boomStand":
      case "straightStand":
        return declareStandPart(params, PART_REFERENCE[params.kind]);
      case "lavalier":
        return declareLavalierPart(params, PART_REFERENCE.lavalier);
      case "deskStand":
        return declareDeskStandPart(params, PART_REFERENCE.deskStand);
    }
  }

  /** Every size and the mass of one microphone or stand of each kind, metres, degrees and kilograms. */
  export const PART_REFERENCE = MICROPHONE_PARTS;

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kind and what of it differs from its {@link PART_REFERENCE} and its {@link BUILDS}. */
  export type IPartParams<Own extends Kind = Kind> = {
    readonly [K in Own]: Readonly<
      Partial<Record<Exclude<keyof (typeof PART_REFERENCE)[K], "mass">, PartMeasure>>
    > &
      IPartForms[K] & {
        readonly kind: K;

        /** Mass of the whole, kilograms. */
        readonly kg?: number;
      };
  }[Own];

  /** What the author chooses of each kind beside its sizes. */
  export interface IPartForms {
    /** A microphone in the hand has no choice. */
    readonly handheld: object;

    /** A boom stand, whose top and foot may be a straight stand's. */
    readonly boomStand: Partial<IStandForm> & { readonly build?: Partial<IStandBuild> };

    /** A straight stand, whose top and foot may be a boom stand's. */
    readonly straightStand: Partial<IStandForm> & { readonly build?: Partial<IStandBuild> };

    /** A lavalier. */
    readonly lavalier: {
      readonly build?: Partial<ILavalierBuild>;
      /** Measured properties of the complete cable cross section. */
      readonly cable: IAutoMovieModelLine.IMatter;
    };

    /** A desk stand. */
    readonly deskStand: { readonly build?: Partial<IDeskBuild> };
  }

  /**
   * The kinds:
   *
   * - `handheld`: a handheld microphone.
   * - `boomStand`: a tripod boom stand whose boom clip a microphone seats in.
   * - `straightStand`: an upright on a round weighted base with the clip on top.
   * - `lavalier`: a clip-on miniature microphone with a foam windscreen.
   * - `deskStand`: a weighted tabletop pedestal with a gooseneck and mute
   *   button.
   */
  export type Kind =
    | "handheld"
    | "boomStand"
    | "straightStand"
    | "lavalier"
    | "deskStand";

  /** The kinds that stand on a floor and hold a microphone. */
  export type StandKind = "boomStand" | "straightStand";

  /** The form of a floor stand. */
  export interface IStandForm {
    /** What the upright ends in: a `boom` that tilts, or the `clip` alone. */
    top: "boom" | "clip";

    /** What it stands on: three `legs`, or a round weighted `base`. */
    foot: "legs" | "base";
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    handheld: true,
    boomStand: true,
    straightStand: true,
    lavalier: true,
    deskStand: true,
  });

  /**
   * The affordance ids:
   *
   * - Handheld: `grip` (handle), `head` (socket, the working point along the
   *   microphone);
   * - BoomStand: `height` (slider), `tilt` (hinge riding `height`), `mount`
   *   (socket riding `tilt`), `shaftGrip` (round power grip on the fixed lower
   *   tube), `heightClutch` and `tiltKnob` (knobs that free `height` and `tilt`
   *   when turned to their end);
   * - StraightStand: `height`, `heightClutch`, `shaftGrip` and `mount` (socket
   *   riding `height`);
   * - Lavalier: `jaw` (hinge of the clip's back jaw), `mount` (precision pinch on
   *   the clip's back), `wear` (socket between the jaws toward the lapel),
   *   `cableRoot` (where the cable leaves the capsule);
   * - DeskStand: `rest` (downward surface under the rubber), `head` (socket
   *   along the grille), `muteButton` (button on the base's top).
   */
  export type Affordance =
    | "grip"
    | "head"
    | "height"
    | "tilt"
    | "heightClutch"
    | "tiltKnob"
    | "jaw"
    | "mount"
    | "shaftGrip"
    | "wear"
    | "cableRoot"
    | "rest"
    | "muteButton";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `head`, `tail`: a handheld microphone's length, grille diameter
   *   and handle diameter.
   * - `minHeight`, `maxHeight`: a stand's upright at its lowest and highest;
   *   `boom`: its boom; `spread`: its legs' spread; `lower`, `upper`, `leg`: the
   *   diameters of its tubes and legs; `hub`: the height its legs spread from;
   *   `overlap`: tube engagement at its highest, and exposed length at its lowest;
   *   `clip`, `clipWidth`: the clip on the boom; `tilt`: degrees the boom turns
   *   up and down from level.
   * - `mass`: kilograms.
   * - `capsuleLength`, `capsuleDiameter`, `windscreenDiameter`, `clipWidth`,
   *   `clipHeight`, `clipThickness`, `jawGap`, `cableLength`, `cableDiameter`:
   *   `mountLength`: a lavalier's capsule, windscreen, mount, clip and cable;
   *   the mount length runs from the clip's front jaw to the capsule's axis.
   * - `baseDiameter`, `baseHeight`: also a floor stand's round base.
   * - `baseDiameter`, `topDiameter`, `baseHeight`, `baseMass`,
   *   `rubberThickness`, `neckReach`, `neckRise`, `neckDiameter`,
   *   `grilleDiameter`, `grilleLength`, `muteDiameter`, `muteHeight`,
   *   `muteReach`, `muteTravel`: a desk stand's base, gooseneck, grille and mute
   *   button; the base's mass in kilograms.
   */
  export type Dimension =
    | "length"
    | "head"
    | "tail"
    | "minHeight"
    | "maxHeight"
    | "boom"
    | "spread"
    | "mass"
    | "lower"
    | "upper"
    | "leg"
    | "hub"
    | "overlap"
    | "clip"
    | "tilt"
    | "capsuleLength"
    | "capsuleDiameter"
    | "windscreenDiameter"
    | "mountLength"
    | "clipWidth"
    | "clipHeight"
    | "clipThickness"
    | "jawGap"
    | "cableLength"
    | "cableDiameter"
    | "baseDiameter"
    | "topDiameter"
    | "baseHeight"
    | "baseMass"
    | "rubberThickness"
    | "neckReach"
    | "neckRise"
    | "neckDiameter"
    | "grilleDiameter"
    | "grilleLength"
    | "muteDiameter"
    | "muteHeight"
    | "muteReach"
    | "muteTravel";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MICROPHONE_UNITS;

  /**
   * Where a handheld microphone's or a floor stand's sizes come from: the
   * `published` figures of one maker's product, or the author's own `specimen`,
   * which states every one of them.
   */
  export type Size = "published" | "specimen";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Partial<Record<Dimension, number>> & {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /** `published` when absent. */
    size?: Size;
  } & (
      | IHandheld
      | ILavalier
      | IDeskStand
      | IStand
      | IStraightStand
      | IOwnStand
    );

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = MICROPHONE_BANDS;

  /** One layout of each kind. Its sizes are estimates. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    ...MICROPHONE_REFERENCE,
    ...STAND_REFERENCES.estimates,
  };

  /**
   * What has a colour of its own: a handheld microphone's `handle` and `grille`; a
   * floor stand's `stand`, which is its foot, lower tube and clip, its sliding
   * `tubes` and its `locks`; the other names are parts of a lavalier and a desk
   * stand.
   */
  export type Colored = keyof typeof MICROPHONE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = MICROPHONE_COLORS;

  /** How a lavalier is made. */
  export interface ILavalierBuild {
    /** Height of the foam windscreen, of its diameter. */
    foam: number;

    /**
     * How far from the clip's middle the back jaw bends, toward its tip and toward its
     * lever, of the clip's height.
     */
    bend: number;

    /** How far the lever flares out, of the clip's height. */
    lever: number;

    /** Diameter of the mount that holds the capsule, in thicknesses of the clip. */
    mount: number;
  }

  /** How a desk stand is made. */
  export interface IDeskBuild {
    /**
     * The grille from the capsule on, whose own radius it begins with.
     *
     * @minItems 1
     */
    grille: readonly IRing[];

    /** Radius of the band's wire round the grille, of the grille's. */
    band: number;

    /** Where the band lies, of the grille's length from the capsule on. */
    bandPlace: number;

    /**
     * The mute button from the base up.
     *
     * @minItems 2
     */
    button: readonly IRing[];
  }

  /** One ring of a round part. */
  export interface IRing {
    /** Its place, of the part's length. */
    at: number;

    /** Its radius, of the part's. */
    radius: number;
  }

  /** How the clutch and the knob of a floor stand are made. */
  export interface IStandBuild {
    /**
     * The clutch round the top of the lower tube: its diameter and its length, of
     * the lower tube's diameter, and the degrees that free the height.
     */
    clutch: { thick: number; long: number; turn: number };

    /**
     * The knob at a boom's clamp: its diameter and its reach from the middle of the
     * upright, of the upper tube's diameter, and the degrees that free the tilt.
     */
    knob: { thick: number; reach: number; turn: number };

    /** A boom's diameter, of the upper tube's. */
    boom: number;

    /** How deep the clip is, of its width. */
    clip: number;
  }

  /** The builds of what is made of parts whose sizes no maker gives. */
  export interface IBuilds {
    /** A boom stand or a straight stand. */
    stand: IStandBuild;

    /** A lavalier. */
    lavalier: ILavalierBuild;

    /** A desk stand. */
    deskStand: IDeskBuild;
  }

  /** The builds of microphones whose author states none; all of it is an estimate. */
  export const BUILDS: Readonly<IBuilds> = MICROPHONE_BUILDS;

  /** A microphone in the hand. */
  export interface IHandheld {
    kind: "handheld";

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A tabletop microphone. */
  export interface IDeskStand {
    kind: "deskStand";

    /** What the microphone is made to, over {@link BUILDS}. */
    build?: Partial<IDeskBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A clip-on microphone. */
  export interface ILavalier {
    kind: "lavalier";

    /** What the microphone is made to, over {@link BUILDS}. */
    build?: Partial<ILavalierBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What was measured of the cable's whole cross section; stiff when absent. */
    cable?: IAutoMovieModelLine.IMatter;
  }

  /**
   * Authored tripod, telescoping tube and clip sizes in metres, and the boom's
   * tilt in degrees.
   */
  export interface IStand extends Partial<IStandForm> {
    kind: "boomStand";
    top?: "boom";
    foot?: "legs";
    lower: number;
    upper: number;
    leg: number;
    hub: number;
    /** Tube engagement at maximum height and exposed length at minimum height. */
    overlap: number;
    clip: number;
    clipWidth: number;
    tilt: number;

    /** What the stand is made to, over {@link BUILDS}. */
    build?: Partial<IStandBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Authored tube, base and clip sizes of a straight stand in metres. */
  export interface IStraightStand extends Partial<IStandForm> {
    kind: "straightStand";
    top?: "clip";
    foot?: "base";
    lower: number;
    upper: number;

    /** Tube engagement at maximum height and exposed length at minimum height. */
    overlap: number;
    baseHeight: number;
    clip: number;
    clipWidth: number;

    /** What the stand is made to, over {@link BUILDS}. */
    build?: Partial<Pick<IStandBuild, "clutch">>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * A floor stand whose author states its top and its foot, as a boom on a round
   * base or an upright on legs. A maker's figures hold for the parts that the stand
   * shares with its kind; the sizes of the others and the mass are the author's:
   * `boom` and `tilt` of a boom, `spread`, `leg` and `hub` of legs, `baseDiameter` and
   * `baseHeight` of a base.
   */
  export interface IOwnStand extends IStandForm {
    kind: StandKind;
    lower: number;
    upper: number;

    /** Tube engagement at maximum height and exposed length at minimum height. */
    overlap: number;
    clip: number;
    clipWidth: number;

    /** What the stand is made to, over {@link BUILDS}. */
    build?: Partial<IStandBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: KINDS,
    top: kindsOf<IStandForm["top"]>({ boom: true, clip: true }),
    foot: kindsOf<IStandForm["foot"]>({ legs: true, base: true }),
  } as const;
}
