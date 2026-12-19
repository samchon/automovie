import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createLimberArchetype } from "../../../internal/wheeled-carriages/createLimberArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** An artillery limber, after the Ordnance Manual of 1861. */
export namespace AutoMovieArchetypeLimber {
  /**
   * Two-wheeled towing limber.
   *
   * The frame carries an ammunition chest with a hinged lid over the axle, a
   * pole ahead along `+Z` and a pintle hook at its rear for a gun's trail.
   *
   * @param params The model's id and any free dimension the author fixes.
   * @param seed Draws every dimension left free; absent, the middle of each
   *   band.
   * @returns The model with its contact sites, or a finding for each refused
   *   value.
   */
  export function create(
    params: AutoMovieArchetypeLimber.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeLimber.Affordance,
    AutoMovieArchetypeLimber.Dimension
  > {
    return createLimberArchetype(params, seed);
  }

  /**
   * The limber's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "poleLength"
    | "track"
    | "wheelDiameter";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A limber has `coupling`,
   * `chest`, `seat`, `pintle`, `leftSpin` and `rightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /**
   * The model's scene id and overrides of the wheel diameter, track, length,
   * pole length and mass.
   */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    "id" | "wheelDiameter" | "track" | "length" | "poleLength" | "mass"
  >;
}
