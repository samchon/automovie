import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { KEYBOARD_HARDWARE_MODELS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_MODELS";
import { KEYBOARD_HARDWARE_PITCH } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_UNITS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_UNITS";
import { createKeyboardArchetype } from "../../../internal/handheld-electronics/createKeyboardArchetype";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

/** Replays saved desktop keyboards and laptops. */
export namespace AutoMovieArchetypeKeyboard {
  /**
   * Build the desktop keyboard or laptop of a saved recipe, as the kind's own
   * producer builds it.
   *
   * @param params The saved kind with what its producer takes.
   * @param seed The seed used to select a model when omitted.
   * @returns A model declaration with the selected keyboard layout.
   */
  export function create(
    params: AutoMovieArchetypeKeyboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKeyboard.Affordance,
    AutoMovieArchetypeKeyboard.Dimension
  > {
    return createKeyboardArchetype(params, seed);
  }

  /**
   * The kinds: `keyboard`, a full-size desktop keyboard
   * (`AutoMovieArchetypeDesktopKeyboard`), and `laptop`
   * (`AutoMovieArchetypeLaptop`).
   */
  export type Kind = "keyboard" | "laptop";

  /**
   * The affordance ids across both kinds:
   *
   * - `keys`, `homeRow`: the key field and its home row on the deck's top, both
   *   kinds; see `AutoMovieArchetypeDesktopKeyboard.Affordance`.
   * - `screen`, `lid`: a laptop's display and the lid's top edge; see
   *   `AutoMovieArchetypeLaptop.Display`.
   * - `hinge`, `lidGrip`, `powerButton`, `palmRestSteady`, `trackpad`: a laptop's
   *   other contacts; see `AutoMovieArchetypeLaptop.Affordance`.
   */
  export type Affordance =
    | AutoMovieArchetypeDesktopKeyboard.Affordance
    | AutoMovieArchetypeLaptop.Affordance;

  /** The joint that presses each key down along `-Y`. */
  export type Press = `${KeyName}Press`;

  /**
   * The name of every key, after the standard key codes of browsers with a letter
   * for a letter. A key's cap is the part `<name>Cap`.
   */
  export type KeyName =
    | Exclude<Key, Digit | "`" | "-" | "=" | "[" | "]" | "\\" | ";" | "'" | "," | "." | "/" | " ">
    | `digit${Digit}`
    | "backquote"
    | "minus"
    | "equal"
    | "bracketLeft"
    | "bracketRight"
    | "backslash"
    | "semicolon"
    | "quote"
    | "comma"
    | "period"
    | "slash"
    | "space"
    | NamedKey;

  /** The digit keys' characters. */
  export type Digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";

  /**
   * The keys that type no character, each also the id of its contact site: one
   * pitch deep and as wide as the key.
   */
  export type NamedKey =
    | "backspace"
    | "tab"
    | "capsLock"
    | "enter"
    | "shiftLeft"
    | "shiftRight"
    | "controlLeft"
    | "metaLeft"
    | "altLeft"
    | "altRight"
    | "metaRight"
    | "menu"
    | "controlRight";

  /**
   * The character keys' site ids, one per character of the US layout and named by
   * it in lower case, with `" "` for the space bar. Each is a key-pitch square at
   * the key's centre in the frame of `keys`, with `+Y` up on the key's top, and
   * goes down with the key.
   */
  export type Key =
    | "a"
    | "b"
    | "c"
    | "d"
    | "e"
    | "f"
    | "g"
    | "h"
    | "i"
    | "j"
    | "k"
    | "l"
    | "m"
    | "n"
    | "o"
    | "p"
    | "q"
    | "r"
    | "s"
    | "t"
    | "u"
    | "v"
    | "w"
    | "x"
    | "y"
    | "z"
    | "0"
    | "1"
    | "2"
    | "3"
    | "4"
    | "5"
    | "6"
    | "7"
    | "8"
    | "9"
    | "`"
    | "-"
    | "="
    | "["
    | "]"
    | "\\"
    | ";"
    | "'"
    | ","
    | "."
    | "/"
    | " ";

  /** The base's outside dimensions in metres and the whole mass in kilograms. */
  export type Dimension = "width" | "depth" | "height" | "mass" | "closedHeight" | "lidThickness" | "lidMass" | "opening" | "margin";

  /** The saved kind with a manufacturer's model or the author's own sizes. */
  export type IParams =
    | ({ kind: "keyboard" } & AutoMovieArchetypeDesktopKeyboard.IParams)
    | ({ kind: "laptop" } & AutoMovieArchetypeLaptop.IParams);
  /** The individual figures for one manufacturer model. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /** The read model names each kind selects from in `MODELS`. */
  export interface IKindModels {
    /** Apple's Magic Keyboard with Numeric Keypad, and its Touch ID version. */
    keyboard: "numericKeypad" | "touchId";

    /** Apple's MacBook Air M4 in its 13 and 15 inch sizes. */
    laptop: "air13" | "air15";
  }

  /** The manufacturer models shared by the saved kinds. */
  export type Model = IKindModels[Kind];

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    keyboard: true,
    laptop: true,
  });

  /** Distance between adjacent key centres, in metres. */
  export const PITCH: number = KEYBOARD_HARDWARE_PITCH;

  /** The units of recorded dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KEYBOARD_HARDWARE_UNITS;

  /** Manufacturer figures by kind and model. */
  export const MODELS: Readonly<{
    [K in Kind]: Readonly<Record<IKindModels[K], Figures>>;
  }> = KEYBOARD_HARDWARE_MODELS;

  /** The free dimension bands by kind: none, every figure is a model's. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { keyboard: {}, laptop: {} };

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `keyboard` selector. */
    keyboard: (
      params: AutoMovieArchetypeDesktopKeyboard.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeDesktopKeyboard.Affordance,
      AutoMovieArchetypeDesktopKeyboard.Dimension
    >;

    /** The named producer for the saved `laptop` selector. */
    laptop: (
      params: AutoMovieArchetypeLaptop.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeLaptop.Affordance,
      AutoMovieArchetypeLaptop.Dimension
    >;
  }

  /** The public producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    keyboard: AutoMovieArchetypeDesktopKeyboard.create,
    laptop: AutoMovieArchetypeLaptop.create,
  };
}
