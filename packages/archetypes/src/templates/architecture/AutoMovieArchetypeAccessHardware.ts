import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { ACCESS_HARDWARE_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeAccessHardware/ACCESS_HARDWARE_CONSTANTS";
const { ACCESS_HARDWARE_BUILD, ACCESS_HARDWARE_COLORS, ACCESS_HARDWARE_REFERENCE, ACCESS_HARDWARE_UNITS } = ACCESS_HARDWARE_CONSTANTS;
import { declareAccessHardwarePart } from "../../internal/templates/AutoMovieArchetypeAccessHardware/declareAccessHardwarePart";

/** Declares the hardware that opens a door: key, card, keypad or bell. */
export namespace AutoMovieArchetypeAccessHardware {
  /** A measure or symbolic expression passed to the compiler unchanged. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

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

  /** Proportions of the parts, each a share of a size of its kind. */
  export interface IBuild {
    readonly bowCorner: number;
    readonly bowHole: number;
    readonly bowHolePlace: number;
    readonly gripPlace: number;
    readonly blade: readonly { readonly along: number; readonly across: number }[];
    readonly keyHeight: number;
    readonly keyBevel: number;
    readonly readerWidth: number;
    readonly readerHeight: number;
    readonly readerBevel: number;
    readonly housingBevel: number;
    readonly plateBevel: number;
    readonly collarOuter: number;
    readonly collarInner: number;
    readonly collarHeight: number;
    readonly cardCorner: number;
    readonly cardPinch: number;
    readonly cardTap: number;
  }

  /** The proportions of hardware whose author states none; they are estimates. */
  export const BUILD: Readonly<IBuild> = ACCESS_HARDWARE_BUILD;

  /** Named color slots of access hardware. */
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
  export const COLORS: Readonly<Record<Colored, string>> = ACCESS_HARDWARE_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = ACCESS_HARDWARE_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { key: {}, keycard: {}, accessKeypad: {}, doorbell: {} };

  /**
   * One layout of each kind, in metres and kilograms. The keycard has the size
   * ISO/IEC 7810 gives an ID-1 card (https://www.iso.org/standard/31432.html);
   * the rest is an estimate.
   */
  export const REFERENCE = ACCESS_HARDWARE_REFERENCE satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: ["key", "keycard", "accessKeypad", "doorbell"] as const,
  } as const;

  /** What every part of access hardware shares. */
  export interface IPartOptions<Built extends keyof IBuild> {
    /** Its mass, kilograms. */
    readonly mass?: Measure;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<Pick<IBuild, Built>>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** What a key part is made to: any size over {@link REFERENCE}. */
  export interface IKeyPartParams
    extends IPartOptions<"bowCorner" | "bowHole" | "bowHolePlace" | "gripPlace" | "blade">,
      Readonly<Partial<Record<Exclude<keyof typeof REFERENCE.key, "mass">, Measure>>> {
    readonly kind: "key";
  }

  /** What a keycard part is made to: any size over {@link REFERENCE}. */
  export interface IKeycardPartParams
    extends IPartOptions<"cardCorner" | "cardPinch" | "cardTap">,
      Readonly<Partial<Record<Exclude<keyof typeof REFERENCE.keycard, "mass">, Measure>>> {
    readonly kind: "keycard";
  }

  /** What a keypad part is made to: any size over {@link REFERENCE}. */
  export interface IKeypadPartParams
    extends IPartOptions<"keyHeight" | "keyBevel" | "readerWidth" | "readerHeight" | "readerBevel" | "housingBevel">,
      Readonly<Partial<Record<Exclude<keyof typeof REFERENCE.accessKeypad, "mass">, Measure>>> {
    readonly kind: "accessKeypad";
  }

  /** What a doorbell part is made to: any size over {@link REFERENCE}. */
  export interface IDoorbellPartParams
    extends IPartOptions<"plateBevel" | "collarOuter" | "collarInner" | "collarHeight">,
      Readonly<Partial<Record<Exclude<keyof typeof REFERENCE.doorbell, "mass">, Measure>>> {
    readonly kind: "doorbell";
  }

  /** What a part of access hardware is made to. */
  export type IPartParams =
    | IKeyPartParams
    | IKeycardPartParams
    | IKeypadPartParams
    | IDoorbellPartParams;

  /** Authored input alias matching {@link IPartParams}. */
  export type IInput = IPartParams;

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
