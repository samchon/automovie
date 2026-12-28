import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { ACCESS_BUILD } from "../../../internal/access-hardware/ACCESS_BUILD";
import { ACCESS_COLORS } from "../../../internal/access-hardware/ACCESS_COLORS";
import { ACCESS_UNITS } from "../../../internal/access-hardware/ACCESS_UNITS";
import { createAccessHardwareArchetype } from "../../../internal/access-hardware/createAccessHardwareArchetype";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareAccessHardwarePart } from "../../../internal/part-templates/interior/declareAccessHardwarePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the hardware that opens a door: key, card, keypad or bell. */
export namespace AutoMovieArchetypeAccessHardware {
  /**
   * Declare a key or card lying on height zero, or a keypad or doorbell facing
   * `+Z` with its mount face at Z zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createAccessHardwareArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.accessHardware,
    );
  }

  /** A key, a keycard, a numeric keypad or a doorbell. */
  export type Kind = "key" | "keycard" | "accessKeypad" | "doorbell";

  /**
   * - Key: `bowGrip`, `tip`, `bladeAxis`.
   * - Keycard: `pinch`, `tapFace`.
   * - Keypad: `keys0` to `keys9`, `enterKey`, `cardZone`, `mountPlane`.
   * - Doorbell: `button`, `mountPlane`.
   */
  export type Affordance =
    | "bowGrip"
    | "tip"
    | "bladeAxis"
    | "pinch"
    | "tapFace"
    | "keys0"
    | "keys1"
    | "keys2"
    | "keys3"
    | "keys4"
    | "keys5"
    | "keys6"
    | "keys7"
    | "keys8"
    | "keys9"
    | "enterKey"
    | "cardZone"
    | "button"
    | "mountPlane";

  /** Sizes and button travel in metres and the mass in kilograms. */
  export type Dimension =
    | "bowSize"
    | "bladeLength"
    | "bladeWidth"
    | "keyThickness"
    | "cardWidth"
    | "cardHeight"
    | "cardThickness"
    | "plateWidth"
    | "plateHeight"
    | "plateDepth"
    | "keySize"
    | "keyPitch"
    | "buttonDiameter"
    | "buttonDepth"
    | "travel"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Proportions of the parts, each a share of a size of its kind. */
  export interface IBuild {
    /** Radius of a key's rounded bow corners, a share of the bow. */
    bowCorner: number;

    /** Radius of the hole in the bow, a share of the bow. */
    bowHole: number;

    /** Distance of that hole from the bow's middle, away from the blade. */
    bowHolePlace: number;

    /** Where fingers hold the bow, from its middle toward the blade, a share of the bow. */
    gripPlace: number;

    /**
     * The blade's corners counterclockwise from the shoulder's lower one:
     * `along` a share of its length, `across` of its width from its middle.
     */
    blade: readonly { readonly along: number; readonly across: number }[];

    /** Height of a keypad's keys over the plate, a share of the key. */
    keyHeight: number;

    /** Bevel of a keypad's keys, a share of the key. */
    keyBevel: number;

    /** Width of a keypad's card reader, a share of the plate's. */
    readerWidth: number;

    /** Height of the reader over the plate and its bevel, shares of a key. */
    readerHeight: number;
    readerBevel: number;

    /** Bevel of a keypad's housing, a share of its depth. */
    housingBevel: number;

    /** Bevel of a doorbell's plate, a share of its depth. */
    plateBevel: number;

    /** Outer diameter of a doorbell's collar, a multiple of the button's. */
    collarOuter: number;

    /** Inner diameter of the collar, a multiple of the button's. */
    collarInner: number;

    /** Height of the collar, a share of the button's. */
    collarHeight: number;

    /** The radius of a keycard's corners, of its short side. */
    cardCorner: number;

    /** How much of a keycard's edge a hand may pinch, a share of its height. */
    cardPinch: number;

    /** The middle of the half that is tapped, from the card's, a share of its width. */
    cardTap: number;
  }

  /** The proportions of hardware whose author states none; they are estimates. */
  export const BUILD: Readonly<IBuild> = ACCESS_BUILD;

  /**
   * What of the hardware has a color of its own:
   *
   * - `bow`: a key's bow.
   * - `blade`: a key's blade.
   * - `card`: a keycard.
   * - `housing`: a keypad's housing.
   * - `reader`: a keypad's card reader.
   * - `key`: a keypad's keys.
   * - `enter`: a keypad's enter key.
   * - `plate`: a doorbell's plate.
   * - `collar`: the collar round a doorbell's button.
   * - `button`: a doorbell's button.
   */
  export type Colored =
    | "bow"
    | "blade"
    | "card"
    | "housing"
    | "reader"
    | "key"
    | "enter"
    | "plate"
    | "collar"
    | "button";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = ACCESS_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ACCESS_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { key: {}, keycard: {}, accessKeypad: {}, doorbell: {} };

  /**
   * One layout of each kind, in metres and kilograms. The keycard has the size
   * ISO/IEC 7810 gives an ID-1 card (https://www.iso.org/standard/31432.html);
   * the rest is an estimate.
   */
  export const REFERENCE = {
    key: {
      bowSize: 0.022,
      bladeLength: 0.035,
      bladeWidth: 0.008,
      keyThickness: 0.0025,
      mass: 0.008,
    },
    keycard: {
      cardWidth: 0.0856,
      cardHeight: 0.05398,
      cardThickness: 0.00076,
      mass: 0.005,
    },
    accessKeypad: {
      plateWidth: 0.09,
      plateHeight: 0.14,
      plateDepth: 0.02,
      keySize: 0.018,
      keyPitch: 0.025,
      travel: 0.001,
      mass: 0.25,
    },
    doorbell: {
      plateWidth: 0.06,
      plateHeight: 0.09,
      plateDepth: 0.015,
      buttonDiameter: 0.02,
      buttonDepth: 0.006,
      travel: 0.0015,
      mass: 0.08,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      key: true,
      keycard: true,
      accessKeypad: true,
      doorbell: true,
    }),
  } as const;

  /** What a part of access hardware is made to. */
  export type IPartParams =
    | IKeyPartParams
    | IKeycardPartParams
    | IKeypadPartParams
    | IDoorbellPartParams;

  /** What a key part is made to: any size over {@link REFERENCE}. */
  export interface IKeyPartParams
    extends IPartOptions<"bowHole" | "bowHolePlace" | "gripPlace" | "blade">,
      Readonly<
        Partial<
          Record<
            Exclude<keyof typeof REFERENCE.key, "mass">,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "key";
  }

  /** What a keycard part is made to: any size over {@link REFERENCE}. */
  export interface IKeycardPartParams
    extends IPartOptions<"cardPinch" | "cardTap">,
      Readonly<
        Partial<
          Record<
            Exclude<keyof typeof REFERENCE.keycard, "mass">,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "keycard";
  }

  /** What a keypad part is made to: any size over {@link REFERENCE}. */
  export interface IKeypadPartParams
    extends IPartOptions<"keyHeight" | "readerWidth" | "readerHeight">,
      Readonly<
        Partial<
          Record<
            Exclude<keyof typeof REFERENCE.accessKeypad, "mass">,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "accessKeypad";
  }

  /** What a doorbell part is made to: any size over {@link REFERENCE}. */
  export interface IDoorbellPartParams
    extends IPartOptions<"collarOuter" | "collarInner" | "collarHeight">,
      Readonly<
        Partial<
          Record<
            Exclude<keyof typeof REFERENCE.doorbell, "mass">,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "doorbell";
  }

  /** What every part of access hardware shares. */
  export interface IPartOptions<Built extends keyof IBuild> {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Pick<IBuild, Built>>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare access hardware as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Each key of a keypad and the button of a bell has the site `<name>Face`
   * besides. The `base` port is under the middle of a key's bow or of a card, or on the wall
   * behind the middle of the plate.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareAccessHardwarePart(params);
  }
}
