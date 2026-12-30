import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareDesktopKeyboardPart } from "../../../internal/device-forms/declareDesktopKeyboardPart";
import { DESKTOP_KEYBOARD_BUILD } from "../../../internal/handheld-electronics/DESKTOP_KEYBOARD_BUILD";
import { DESKTOP_KEYBOARD_COLORS } from "../../../internal/handheld-electronics/DESKTOP_KEYBOARD_COLORS";
import { DESKTOP_KEYBOARD_MODELS } from "../../../internal/handheld-electronics/DESKTOP_KEYBOARD_MODELS";
import { KEYBOARD_BLOCKS } from "../../../internal/handheld-electronics/KEYBOARD_BLOCKS";
import { KEYBOARD_HARDWARE_UNITS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_UNITS";
import { KEY_PITCH } from "../../../internal/handheld-electronics/KEY_PITCH";
import { createDesktopKeyboardArchetype } from "../../../internal/handheld-electronics/createDesktopKeyboardArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A desktop keyboard with measured layouts and interaction surfaces. */
export namespace AutoMovieArchetypeDesktopKeyboard {
  /**
   * A desktop keyboard whose key blocks, level rows of an ANSI US layout, stand
   * centred across the board together.
   *
   * The base rests centered at the origin with its typing edge toward `+Z`. Each
   * block stands in an opening of the board, and each key's cap presses down. It has
   * the main block alone unless its `blocks` name others of {@link BLOCKS}, such as
   * the function row, the arrow keys and the numeric keypad.
   *
   * @param params A manufacturer's model or the author's own sizes, the margin, the
   *   key blocks, the build and an optional model identifier.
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
    const { detail, ...own } = params;
    return dressModel(
      createDesktopKeyboardArchetype(own, seed),
      detail,
      PROP_DETAILS.keyboard,
    );
  }

  /**
   * A desktop keyboard as a composable part, at the sizes and the mass of a catalogue model
   * where the author states no other.
   *
   * Every key is a control of its own, by the names of {@link Press}, and its site goes down
   * with it. A keyboard of the author's own sizes weighs by its matter unless `kg` states its
   * mass.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDesktopKeyboardPart(
      { ...params, margin: params.margin ?? REFERENCE.margin, blocks: params.blocks ?? BLOCKS.main },
      MODELS,
      { ...BUILD, ...params.build },
    );
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from a catalogue model, from {@link REFERENCE} and from {@link BUILD}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<"width" | "depth" | "height" | "margin", PartMeasure>>
    > {
    /** The catalogue model; `numericKeypad` when absent. */
    readonly model?: Model;

    /**
     * Its key blocks; `BLOCKS.main` when absent.
     *
     * @minItems 1
     */
    readonly blocks?: readonly IKeyBlock[];
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole keyboard, kilograms. */
    readonly kg?: number;
  }

  /* The parameters and contact identifiers of {@link AutoMovieArchetypeDesktopKeyboard}. */
  /**
   * Apple's Magic Keyboards read, both 418.7 by 114.9 mm and 10.9 mm thick:
   *
   * - `numericKeypad`: the Magic Keyboard with Numeric Keypad, 0.39 kg.
   * - `touchId`: the Magic Keyboard with Touch ID and Numeric Keypad, 0.369 kg.
   *
   * Apple states no places of their keys. All blocks fit on them only closer together
   * and at a `pitch` below the full one, which their author estimates.
   */
  export type Model = keyof typeof DESKTOP_KEYBOARD_MODELS;

  /**
   * `keyPitch` is the centre spacing of two adjacent single keys in metres.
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
    | "keyPitch"
    | "closedHeight"
    | "lidThickness"
    | "lidMass"
    | "opening";

  /**
   * The affordance ids. The keyboard lies flat with its front edge toward `+Z`,
   * and each frame is unrotated with `+Y` up on the keys' top:
   *
   * - `keys`: all rows of keys together, with the supplied front and side margin.
   * - `homeRow`: the home row from `a` to `;`, ten keys wide and one key deep, framed
   *   at its middle, where the fingers rest to type.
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
   * The keys that type no character, and those of the numeric keypad, whose
   * characters the main block has too. Each is also the id of its contact site, as
   * wide and as deep as the key.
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
    | "controlRight"
    | "escape"
    | `f${Exclude<Digit, "0"> | "10" | "11" | "12"}`
    | "printScreen"
    | "scrollLock"
    | "pause"
    | "insert"
    | "home"
    | "pageUp"
    | "delete"
    | "end"
    | "pageDown"
    | "arrowUp"
    | "arrowLeft"
    | "arrowDown"
    | "arrowRight"
    | "numLock"
    | `numpad${Digit | "Divide" | "Multiply" | "Subtract" | "Add" | "Enter" | "Decimal"}`;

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

  /**
   * The blocks of a full-size keyboard.
   *
   * - `main`: the characters with the keys round them, five rows.
   * - `functions`: Escape and F1 to F12.
   * - `system`: Print Screen, Scroll Lock and Pause, in the row of the functions.
   * - `navigation`: Insert, Home, Page Up, Delete, End and Page Down.
   * - `arrows`: the arrow keys.
   * - `keypad`: the numeric keypad.
   */
  export type BlockName =
    | "main"
    | "functions"
    | "system"
    | "navigation"
    | "arrows"
    | "keypad";

  /** Keys that stand together in one opening of the board. */
  export interface IKeyBlock {
    /** Its left edge, in key pitches from that of the main block. */
    left: number;

    /**
     * Its rows. Keys do not overlap.
     *
     * @minItems 1
     */
    rows: readonly IKeyRow[];
  }

  /** Keys side by side. */
  export interface IKeyRow {
    /** The middle of the row, in key pitches from the home row toward the typist. */
    row: number;

    /** Its left edge, in key pitches from that of its block; 0 when absent. */
    left?: number;

    /** How deep its keys are, in key pitches; 1 when absent. */
    depth?: number;

    /**
     * Its keys from the left.
     *
     * @minItems 1
     */
    keys: readonly LaidKey[];
  }

  /** A key with its width in key pitches, and the character it types if it types one. */
  export type LaidKey =
    | readonly [name: Exclude<KeyName, NamedKey>, width: number, character: Key]
    | readonly [name: NamedKey, width: number];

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
  export interface ICommonParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Front and side key field inset in metres. */
    margin: number;

    /**
     * Its key blocks, `BLOCKS.main` when absent. Take others from {@link BLOCKS}, move
     * one with another `left`, or state blocks of its own. No key stands twice, and
     * blocks keep apart.
     *
     * @minItems 1
     */
    blocks?: readonly IKeyBlock[];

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

    /** Distance between the centres of two neighbouring keys, metres; {@link PITCH} at full size. */
    pitch: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = DESKTOP_KEYBOARD_BUILD;

  /**
   * The blocks of a full-size keyboard, each where it stands beside the main one. All
   * together, 22.5 key pitches by 6.25, are `Object.values(BLOCKS).flat()`.
   */
  export const BLOCKS: Readonly<Record<BlockName, readonly IKeyBlock[]>> = KEYBOARD_BLOCKS;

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

  /** Distance between the centres of two neighbouring keys of full size, metres. */
  export const PITCH: number = KEY_PITCH;

  /** No dimension has a sampling range; every figure is a model's or the author's. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;

  /**
   * Reference key-field margin in metres, for display and for callers without
   * a measured keyboard margin.
   */
  export const REFERENCE: Readonly<Pick<ICommonParams, "margin">> = {
    margin: 0.01,
  };
}
