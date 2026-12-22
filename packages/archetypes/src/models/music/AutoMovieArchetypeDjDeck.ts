import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createDjDeckArchetype } from "../../internal/dj-deck/createDjDeckArchetype";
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
  }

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
