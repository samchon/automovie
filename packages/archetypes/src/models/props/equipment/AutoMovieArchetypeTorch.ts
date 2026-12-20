import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TORCH_HEAD_DIAMETER } from "../../../internal/practical-lighting/TORCH_HEAD_DIAMETER";
import { TORCH_MODELS } from "../../../internal/practical-lighting/TORCH_MODELS";
import { TORCH_UNITS } from "../../../internal/practical-lighting/TORCH_UNITS";
import { createTorchArchetype } from "../../../internal/practical-lighting/createTorchArchetype";

/**
 * Declares a handheld electric flashlight with lens and momentary switch
 * contacts.
 */
export namespace AutoMovieArchetypeTorch {
  /**
   * Declare a Maglite-style flashlight standing on its tail along `+Y`.
   *
   * The barrel grip faces `-Z`, the lens follows the upward beam axis, and the
   * switch on the `+Z` side presses inward by `switchTravel` metres.
   *
   * @param params Source location, optional scene ID, explicit head length,
   *   switch offset and switch travel, and Maglite model selection (or supply
   *   a compiler `seed` to draw the model). The ID defaults to `torch`.
   * @param seed Compiler seed for choosing the model when `params.model` is
   *   omitted.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTorch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTorch.Affordance,
    AutoMovieArchetypeTorch.Dimension
  > {
    return createTorchArchetype(params, seed);
  }

  /**
   * Shared head diameter for both Maglite D-cell LED models, 0.057 metres.
   *
   * @see https://maglite.com/pages/specifications-maglite-2-cell-d-led-flashlight
   * @see https://maglite.com/pages/specifications-maglite-3-cell-d-led-flashlight
   */
  export const HEAD_DIAMETER: number = TORCH_HEAD_DIAMETER;

  /** Barrel `grip`, axial `lens` and inward-moving side `switch`. */
  export type Affordance = "grip" | "lens" | "switch";

  /**
   * Tail-to-lens length, barrel diameter, head length, switch offset and
   * switch travel in metres. Battery-inclusive mass is in kilograms.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "mass"
    | "headLength"
    | "switchOffset"
    | "switchTravel";

  /** Units used by the flashlight declaration. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TORCH_UNITS;

  /**
   * Source location, optional scene ID, model selection and explicit head and
   * switch dimensions. The selected catalogue row supplies length, diameter
   * and mass together; explicit overrides of those measurements are refused.
   */
  export interface IParams extends Partial<
    Record<"length" | "diameter" | "mass", number>
  > {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Selects a Maglite D-cell model. Supply this or a compiler `seed`. */
    model?: Model;

    /** Scene object ID, defaulting to `torch`. */
    id?: string;

    /** Axial length of the wider head in metres. */
    headLength: number;

    /** Distance from the head down the barrel to the switch in metres. */
    switchOffset: number;

    /** Inward button travel of the switch toward the barrel in metres. */
    switchTravel: number;
  }

  /** Correlated length, barrel diameter and battery-inclusive mass of one model. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /** Maglite 2-cell and 3-cell D LED models, `twoCellD` and `threeCellD`. */
  export type Model = "twoCellD" | "threeCellD";

  /**
   * Whole flashlight dimensions and masses with batteries. The models share the
   * same barrel diameter.
   *
   * @see https://maglite.com/pages/specifications-maglite-2-cell-d-led-flashlight
   * @see https://maglite.com/pages/specifications-maglite-3-cell-d-led-flashlight
   */
  export const MODELS: Readonly<Record<Model, Figures>> = TORCH_MODELS;
}
