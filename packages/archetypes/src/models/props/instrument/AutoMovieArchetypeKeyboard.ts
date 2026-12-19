import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { KEYBOARD_HARDWARE_LID } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_LID";
import { KEYBOARD_HARDWARE_LID_THICKNESS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_LID_THICKNESS";
import { KEYBOARD_HARDWARE_MARGIN } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_MARGIN";
import { KEYBOARD_HARDWARE_MODELS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_MODELS";
import { KEYBOARD_HARDWARE_PITCH } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_UNITS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_UNITS";
import { createKeyboardArchetype } from "../../../internal/handheld-electronics/createKeyboardArchetype";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

/** Replays saved desktop keyboards and laptops. */
export namespace AutoMovieArchetypeKeyboard {
  /**
   * Build the desktop keyboard or laptop of a saved recipe. A laptop built here
   * stands open without a hinge; `AutoMovieArchetypeLaptop` builds one that
   * closes.
   *
   * @param params The saved kind, model and optional identifier.
   * @param seed The seed used to select a model when omitted.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeKeyboard.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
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
   * - `screen`, `lid`: a laptop's display face and the lid's top edge; see
   *   `AutoMovieArchetypeLaptop.Display`.
   */
  export type Affordance = "keys" | "homeRow" | "screen" | "lid" | Key;

  /**
   * The key ids, one per character of the US layout and named by it in lower
   * case, with `" "` for the space bar. Each is a key-pitch square at the key's
   * centre in the frame of `keys`, with `+Y` up on the key's top.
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
  export type Dimension = "width" | "depth" | "height" | "mass";

  /** The saved kind, manufacturer model and optional identifier. */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /**
   * One kind's parameters, offering only the models that kind reads. A model
   * fixes every dimension, so a dimension given here is refused.
   */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Which keyboard. */
    kind: K;

    /** The kind's model; drawn from the seed when absent. */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `keyboard` when absent. */
    id?: string;
  }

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
  export const KINDS: readonly Kind[] = ["keyboard", "laptop"];

  /** Distance between adjacent key centres, in metres. */
  export const PITCH: number = KEYBOARD_HARDWARE_PITCH;

  /** Case edge to key-field margin, in metres. */
  export const MARGIN: number = KEYBOARD_HARDWARE_MARGIN;

  /** Inclination of the open lid, in degrees. */
  export const LID: number = KEYBOARD_HARDWARE_LID;

  /** Thickness of the open lid, in metres. */
  export const LID_THICKNESS: number = KEYBOARD_HARDWARE_LID_THICKNESS;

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
      params?: AutoMovieArchetypeDesktopKeyboard.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeDesktopKeyboard.Affordance,
      AutoMovieArchetypeDesktopKeyboard.Dimension
    >;

    /** The named producer for the saved `laptop` selector. */
    laptop: (
      params?: AutoMovieArchetypeLaptop.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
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
