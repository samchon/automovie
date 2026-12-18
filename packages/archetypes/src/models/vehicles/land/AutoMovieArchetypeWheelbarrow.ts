import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createWheelbarrowArchetype } from "../../../internal/wheeled-carriages/createWheelbarrowArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A wheelbarrow pushed by hand. */
export namespace AutoMovieArchetypeWheelbarrow {
  /**
   * Wheelbarrow.
   *
   * A tray over one front wheel and two legs, with two handles reaching back to
   * `-Z`. It rests on its wheel and legs.
   *
   * @param params The model's id and any free dimension the author fixes.
   * @param seed Draws every dimension left free; absent, the middle of each
   *   band.
   * @returns The model with its contact sites, or a finding for each refused
   *   value.
   */
  export function create(
    params: AutoMovieArchetypeWheelbarrow.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeWheelbarrow.Affordance,
    AutoMovieArchetypeWheelbarrow.Dimension
  > {
    return createWheelbarrowArchetype(params, seed);
  }

  /**
   * The wheelbarrow's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "gripDiameter"
    | "handleHeight"
    | "handleSpacing"
    | "length"
    | "mass"
    | "wheelDiameter"
    | "width";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A wheelbarrow has the handgrips
   * `leftHandle` and `rightHandle` and the tray's `load`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /**
   * The model's scene id and overrides of the dimensions picked here, each as
   * `AutoMovieArchetypeCart.IParams` documents it.
   */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    | "id"
    | "length"
    | "width"
    | "handleHeight"
    | "handleSpacing"
    | "gripDiameter"
    | "wheelDiameter"
    | "mass"
  >;
}
