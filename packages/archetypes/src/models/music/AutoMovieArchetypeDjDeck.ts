import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createDjDeckArchetype } from "../../internal/dj-deck/createDjDeckArchetype";
import { DJ_BUILD } from "../../internal/dj-deck/DJ_BUILD";
import { DJ_UNITS } from "../../internal/dj-deck/DJ_UNITS";

/** Declares a two-platter DJ controller. */
export namespace AutoMovieArchetypeDjDeck {
  /**
   * Declare a controller on height zero, its operator at `+Z`.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createDjDeckArchetype(params, seed);
  }

  /**
   * - `leftPlatter`, `rightPlatter`: cranks that spin each platter.
   * - `crossfader`, `channelFaderLeft`, `channelFaderRight`: sliders.
   * - `eqHighLeft` and the five like it: equaliser knobs.
   * - `cueLeft`, `cueRight`: cue buttons.
   * - `eqKnobs`, `cueButtons`: the areas over all six knobs and both buttons.
   */
  export type Affordance =
    | "leftPlatter"
    | "rightPlatter"
    | "crossfader"
    | "channelFaderLeft"
    | "channelFaderRight"
    | "eqHighLeft"
    | "eqMidLeft"
    | "eqLowLeft"
    | "eqHighRight"
    | "eqMidRight"
    | "eqLowRight"
    | "cueLeft"
    | "cueRight"
    | "eqKnobs"
    | "cueButtons";

  /**
   * Sizes and travels in metres, `knobTravel` in degrees either way and the mass
   * in kilograms. `height` is the deck's top.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "platterDiameter"
    | "platterHeight"
    | "faderTravel"
    | "knobDiameter"
    | "knobTravel"
    | "buttonSize"
    | "buttonTravel"
    | "mass";

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;

    /** What the console is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** How a console is made. */
  export interface IBuild {
    /** Where the controls lie. */
    layout: ILayout;

    /** Thickness of the deck plate, of the height. */
    deck: number;

    /** Diameter of a platter's rim, of the platter's. */
    rim: number;

    /** Least room between two knobs, of a knob's diameter. */
    fingers: number;

    /** The caps of the faders, in button sizes. */
    cap: ICap;

    /** Color of the feet, as `#rrggbb`. */
    footColor: string;

    /** Color of the housing under the deck plate. */
    consoleColor: string;

    /** Color of the deck plate. */
    deckColor: string;

    /** Color of the shafts under the platters and the knobs. */
    spindleColor: string;

    /** Color of the platters. */
    platterColor: string;

    /** Color of the platters' rims. */
    rimColor: string;

    /** Color of the marks on the platters and the knobs. */
    markColor: string;

    /** Color of the knobs. */
    knobColor: string;

    /** Color of the faders' stems. */
    stemColor: string;

    /** Color of the faders' caps. */
    faderColor: string;

    /** Color of the lines on those caps. */
    faderMarkColor: string;

    /** Color of the cue buttons. */
    cueColor: string;
  }

  /**
   * Places from the console's middle, in shares of its width along `X` and of its
   * depth along `Z`, positive toward the operator.
   */
  export interface ILayout {
    /** The right platter; the left one mirrors it, and a cue lies before each. */
    platter: Readonly<Record<"x" | "z", number>>;

    /** The right column of knobs and its fader; the left one mirrors it. */
    mixer: number;

    /** The rows of the high, the mid and the low knobs. */
    knobs: readonly [number, number, number];

    /** The middle of the channel faders. */
    channel: number;

    /** The crossfader. */
    crossfader: number;
  }

  /** A fader's cap. */
  export interface ICap {
    /** Its size along the slot. */
    length: number;
    height: number;
  }

  /** The build of a console whose author states none; all of it is authored. */
  export const BUILD: Readonly<IBuild> = DJ_BUILD;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DJ_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored console in metres, degrees and kilograms; not measured. */
  export const REFERENCE = {
    width: 0.66,
    depth: 0.33,
    height: 0.055,
    platterDiameter: 0.2,
    platterHeight: 0.018,
    faderTravel: 0.06,
    knobDiameter: 0.02,
    knobTravel: 135,
    buttonSize: 0.022,
    buttonTravel: 0.002,
    mass: 5,
  } as const satisfies Readonly<Record<Dimension, number>>;
}
