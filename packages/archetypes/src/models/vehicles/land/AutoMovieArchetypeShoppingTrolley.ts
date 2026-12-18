import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createShoppingTrolleyArchetype } from "../../../internal/wheeled-carriages/createShoppingTrolleyArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A shopping trolley pushed by hand. */
export namespace AutoMovieArchetypeShoppingTrolley {
  /**
   * Shopping trolley.
   *
   * A basket on four castors, pushed by the one bar across its back at `-Z`.
   *
   * @param params The model's id, which castors, and any free dimension the
   *   author fixes.
   * @param seed Draws every choice and dimension left free; absent, the first
   *   castors and the middle of each band.
   * @returns The model with its contact sites, or a finding for each refused
   *   value.
   */
  export function create(
    params: AutoMovieArchetypeShoppingTrolley.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeShoppingTrolley.Affordance,
    AutoMovieArchetypeShoppingTrolley.Dimension
  > {
    return createShoppingTrolleyArchetype(params, seed);
  }

  /**
   * The trolley's dimensions, metres and the mass in kilograms, each as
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
   * `AutoMovieArchetypeCart.Affordance`. A trolley has the push bar's
   * `handle`, `leftHandle` and `rightHandle` and the basket's `load`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions and which castors. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    | "id"
    | "length"
    | "width"
    | "handleHeight"
    | "handleSpacing"
    | "gripDiameter"
    | "mass"
  > {
    /** Which castors, by diameter; drawn from the seed when absent. */
    castor?: AutoMovieArchetypeCart.Castor;
  }
}
