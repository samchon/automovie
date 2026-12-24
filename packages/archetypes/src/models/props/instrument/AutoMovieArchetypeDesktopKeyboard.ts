import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { DESKTOP_KEYBOARD_BUILD } from "../../../internal/handheld-electronics/DESKTOP_KEYBOARD_BUILD";
import { KEYBOARD_HARDWARE_BLOCK } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_BLOCK";
import { KEYBOARD_HARDWARE_UNITS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_UNITS";
import { DESKTOP_KEYBOARD_MODELS } from "../../../internal/handheld-electronics/DESKTOP_KEYBOARD_MODELS";
import { createDesktopKeyboardArchetype } from "../../../internal/handheld-electronics/createDesktopKeyboardArchetype";
import { DESKTOP_KEYBOARD_COLORS } from "../../../internal/handheld-electronics/DESKTOP_KEYBOARD_COLORS";

/** A desktop keyboard with measured layouts and interaction surfaces. */
export namespace AutoMovieArchetypeDesktopKeyboard {
  /**
   * A desktop keyboard whose main key block, five level rows of an ANSI US
   * layout, stands centred across the board.
   *
   * The base rests centered at the origin with its typing edge toward `+Z`. Each
   * key's cap stands in an opening of the board and presses down. The function
   * row, the arrow keys and a numeric keypad are not modelled.
   *
   * @param params A manufacturer's model or the author's own sizes, the margin,
   *   the build and an optional model identifier.
   * @param seed The seed used to select a model when omitted.
   * @returns A model declaration with the selected keyboard layout.
   */
  export function create(
    params: AutoMovieArchetypeDesktopKeyboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDesktopKeyboard.Affordance,
    AutoMovieArchetypeDesktopKeyboard.Dimension
  > {
    return createDesktopKeyboardArchetype(params, seed);
  }

  /* The parameters and contact identifiers of {@link AutoMovieArchetypeDesktopKeyboard}. */
  /**
   * Apple's Magic Keyboards read, both 418.7 by 114.9 mm and 10.9 mm thick:
   *
   * - `numericKeypad`: the Magic Keyboard with Numeric Keypad, 0.39 kg.
   * - `touchId`: the Magic Keyboard with Touch ID and Numeric Keypad, 0.369 kg.
   */
  export type Model = "numericKeypad" | "touchId";

  /**
   * The board's outside dimensions and its margin in metres and the whole mass in
   * kilograms. A keyboard reads `width`, `depth`, `height`, `mass` and `margin`; the
   * others belong to a laptop, whose deck is the same keyboard.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "mass"
    | "margin"
    | "closedHeight"
    | "lidThickness"
    | "lidMass"
    | "opening";

  /**
   * The affordance ids. The keyboard lies flat with its front edge toward `+Z`,
   * and each frame is unrotated with `+Y` up on the keys' top:
   *
   * - `keys`: five 19.05 mm rows with the supplied front and side margin.
   * - `homeRow`: the home row, the third row from the front, ten keys wide and
   *   one key deep, framed at its middle, where the fingers rest to type.
   * - Each character of the US layout (`Key`): that
   *   key's cap, a key-pitch square at its centre, with the rows staggered as
   *   on an ANSI keyboard.
   * - Each other key (`NamedKey`): that key's cap.
   * - `aPress`, `digit1Press`, `enterPress` and so on
   *   (`Press`): the joint that presses the key; the
   *   key's site goes down with it.
   */
  export type Affordance =
    | "homeRow"
    | "keys"
    | Key
    | NamedKey
    | Press;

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

  /** A maker's keyboard or one of the author's own sizes. */
  export type IParams = IPublishedParams | ISpecimenParams;

  /** A manufacturer's keyboard. */
  export interface IPublishedParams extends ICommonParams {
    sizes?: "published";

    /** The manufacturer model, selected with the seed when omitted. */
    model?: Model;
  }

  /** A keyboard of the author's own sizes, metres and kilograms. */
  export interface ISpecimenParams
    extends
      ICommonParams,
      Record<"width" | "depth" | "height" | "mass", number> {
    sizes: "specimen";
  }

  /** What every keyboard takes. */
  export interface ICommonParams {
    location?: IAutoMovieCompilerLocation;
    /** Front and side key field inset in metres. */
    margin: number;
    /** The identifier the scene uses. */
    id?: string;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a keyboard is made, in shares of its height unless stated. */
  export interface IBuild {
    /** The plate under the keys. */
    floor: number;

    /** How far the caps stand over the board. */
    proud: number;

    /**
     * A key's stroke. A floor and a `room` too thick for the height are
     * reported.
     */
    press: number;

    /** Room under a key's cap, in strokes, at least one. */
    room: number;

    /** The gap between two caps, of the key pitch. */
    gap: number;
  }

  /** The authored build. */
  export const BUILD: Readonly<IBuild> = DESKTOP_KEYBOARD_BUILD;

  /** What has a colour of its own. */
  export type Colored = "board" | "key";

  /** The authored colours of a desktop keyboard whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DESKTOP_KEYBOARD_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KEYBOARD_HARDWARE_UNITS;

  /** Each model's sizes and mass as its maker states them, taken whole. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = DESKTOP_KEYBOARD_MODELS;

  /** Distance between the centres of two neighbouring keys, metres. */
  export const PITCH: number = KEYBOARD_HARDWARE_BLOCK.pitch;

  /** No dimension has a sampling range; every figure is a model's or the author's. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};
}
