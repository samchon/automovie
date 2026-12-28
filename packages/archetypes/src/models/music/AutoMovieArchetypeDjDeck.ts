import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { DJ_BUILD } from "../../internal/dj-deck/DJ_BUILD";
import { DJ_COLORS } from "../../internal/dj-deck/DJ_COLORS";
import { DJ_DRAWINGS } from "../../internal/dj-deck/DJ_DRAWINGS";
import { DJ_DRESS } from "../../internal/dj-deck/DJ_DRESS";
import { DJ_UNITS } from "../../internal/dj-deck/DJ_UNITS";
import { createDjDeckArchetype } from "../../internal/dj-deck/createDjDeckArchetype";
import { declareDjDeckPart } from "../../internal/dj-forms/declareDjDeckPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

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
    const { detail, ...console } = params;
    return dressModel(
      createDjDeckArchetype(console, seed),
      detail,
      DJ_DRESS,
      () => DJ_DRAWINGS,
    );
  }

  /**
   * A controller as a composable part, at the sizes of {@link REFERENCE} where the author states no
   * other.
   *
   * It stands as {@link create} stands it, and its controls and its places have the names of
   * {@link Affordance}. The touched top of each platter, knob, fader and button has the name of its
   * control and moves with it. A fader counts metres from the middle of its way, a channel's away
   * from the operator and the crossfader's toward `+X`. The reference mass holds for the reference
   * sizes, and any other console weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDjDeckPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole console, kilograms. */
    readonly kg?: number;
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
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** What the console is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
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

    /** Height of a foot, of the height. */
    footHeight: number;

    /** Radius of a foot, of the width. */
    footRadius: number;

    /** Where a foot stands from the middle: of the width, and of the depth. */
    footPlace: readonly [number, number];

    /** Bevel of the housing, of the height. */
    consoleBevel: number;

    /** Size of the deck plate, of the width and of the depth. */
    plate: readonly [number, number];

    /** Radius of its corners, of the width. */
    plateCorner: number;

    /** Height of a spindle over the deck, of a platter's height. */
    spindleHeight: number;

    /** Radius of a spindle, of a platter's diameter. */
    spindleRadius: number;

    /** Height of a platter's rim, of the platter's. */
    rimHeight: number;

    /** The mark on a platter: its width of the platter's diameter, its height of the platter's and its length of the diameter. */
    platterMark: readonly [number, number, number];

    /** How far the middle of that mark lies away from the operator, of the platter's diameter. */
    platterMarkBehind: number;

    /** Room between the deck and a knob, of the knob's diameter. */
    knobGap: number;

    /** Height of a knob, of its diameter. */
    knobHeight: number;

    /** Height up to which a knob is a cylinder, of its diameter. */
    knobSkirt: number;

    /** Radius of its top, of its diameter. */
    knobTop: number;

    /** Radius of its shaft, of its diameter. */
    knobShaft: number;

    /** Width, height and length of the mark on it, of its diameter. */
    knobMark: readonly [number, number, number];

    /** How far the middle of that mark lies from the knob's, of its diameter. */
    knobMarkBehind: number;

    /** Room between the deck and a fader's cap, in button sizes. */
    capGap: number;

    /** Bevel of a fader's cap, in button sizes. */
    capBevel: number;

    /** A fader's stem across and along its way, in button sizes. */
    stem: readonly [number, number];

    /** The slot of a fader: its width, and how much longer than the way it is, in button sizes. */
    slot: readonly [number, number];

    /** Radius of the corners of the openings in the deck plate, in button sizes. */
    slotCorner: number;

    /** The line on a fader's cap across the way, in height and along the way, in button sizes. */
    faderMark: readonly [number, number, number];

    /** How far a cue button stands over the deck, in its own travels. */
    cueRise: number;

    /** Side of the opening round a cue button, in button sizes. */
    cueOpening: number;

    /** Bevel of a cue button, in its own travels. */
    cueBevel: number;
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

  /** The build of a console whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = DJ_BUILD;

  /**
   * What of a deck has a color of its own:
   *
   * - `foot`: the feet.
   * - `console`: the housing under the deck plate.
   * - `deck`: the deck plate.
   * - `spindle`: the shafts under the platters and the knobs.
   * - `platter`: the platters.
   * - `rim`: the platters' rims.
   * - `mark`: the marks on the platters and the knobs.
   * - `knob`: the knobs.
   * - `stem`: the faders' stems.
   * - `fader`: the faders' caps.
   * - `faderMark`: the lines on those caps.
   * - `cue`: the cue buttons.
   */
  export type Colored =
    | "foot"
    | "console"
    | "deck"
    | "spindle"
    | "platter"
    | "rim"
    | "mark"
    | "knob"
    | "stem"
    | "fader"
    | "faderMark"
    | "cue";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = DJ_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DJ_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One console in metres, degrees and kilograms; its sizes are estimates. */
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
