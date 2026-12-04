import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { buildCartConstruction } from "../internal/wheeled-carriages/buildCartConstruction";
import { buildCartWheelbarrow } from "../internal/wheeled-carriages/buildCartWheelbarrow";

/** Canonical producer and authoring contract for Wheelbarrow. */
export namespace AutoMovieArchetypeWheelbarrow {
  /**
   * Wheelbarrow.
   *
   * A hand-pushed tray with a central wheel and distinct left and right grips.
   * It rests on the floor with its handles at −Z.
   *
   * @param params The scene identity and the dimensions and catalogue choices
   *   this carrier admits.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeWheelbarrow.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWheelbarrow.Affordance,
    AutoMovieArchetypeWheelbarrow.Dimension
  > {
    return buildCartConstruction(
      "wheelbarrow",
      params,
      seed,
      buildCartWheelbarrow,
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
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
   * `AutoMovieArchetypeCart.Affordance`. This producer builds the handgrips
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
