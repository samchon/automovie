import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import type { MOBILITY_AID_MODELS } from "./MOBILITY_AID_MODELS";

/** What a cane, a walking frame or an infusion stand is declared from. */
export interface IMobilityAidInputs
  extends Readonly<Partial<Record<IMobilityAidInputs.Dimension, number>>> {
  readonly location?: IAutoMovieCompilerLocation;
  readonly id?: string;
  readonly kind?: IMobilityAidInputs.Kind;
  readonly variant?: "standard";
  readonly sizes?: "published" | "specimen";
  readonly model?: IMobilityAidInputs.Model;
  readonly build?: object;
  readonly colors?: object;
}
export namespace IMobilityAidInputs {
  /** A walking `cane`, a `walker`, which is a walking frame, or an `infusionStand`. */
  export type Kind = "cane" | "walker" | "infusionStand";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the handle's top above the floor; an infusion stand's top, where
   *   its hooks are.
   * - `diameter`: a cane's shaft, a walker's tube, an infusion stand's outer
   *   tube.
   * - `width`, `depth`: a walker's across `X` and along `Z`; `width` an infusion
   *   stand's base diameter.
   * - `wheelWidth`, `wheelDiameter`: a walker's front wheels.
   * - `handleLength`, `handleDiameter`: a cane's handle.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "width"
    | "depth"
    | "mass"
    | "wheelWidth"
    | "wheelDiameter"
    | "handleLength"
    | "handleDiameter";

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The walkers read: Drive Medical's deluxe two-button folding walker, adult
   * (10210-1, 10210-4ASM) and junior (10211-4ASM).
   */
  export type Model = keyof typeof MOBILITY_AID_MODELS.walker;
}
