import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createRickshawArchetype } from "../../../internal/wheeled-carriages/createRickshawArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A rickshaw drawn by a runner. */
export namespace AutoMovieArchetypeRickshaw {
  /**
   * Pedestrian-drawn rickshaw.
   *
   * The seat stands over the axle with a footboard ahead of it. Two shafts
   * reach forward along `+Z` to where the runner holds them.
   *
   * @param params The model's id, which read rickshaw, and any free dimension
   *   the author fixes.
   * @param seed Draws every choice and dimension left free; absent, the first
   *   model and the middle of each band.
   * @returns The model with its contact sites, or a finding for each refused
   *   value.
   */
  export function create(
    params: AutoMovieArchetypeRickshaw.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeRickshaw.Affordance,
    AutoMovieArchetypeRickshaw.Dimension
  > {
    return createRickshawArchetype(params, seed);
  }

  /**
   * The read rickshaws, each picked whole: `edo89210382` and `edo90360001`,
   * Edo-Tokyo Museum objects 89210382 and 90360001, and `powerhouse245268`, the
   * Powerhouse Museum's 245268.
   */
  export type Model = "edo89210382" | "edo90360001" | "powerhouse245268";

  /**
   * The rickshaw's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "gripHeight"
    | "length"
    | "mass"
    | "wheelDiameter"
    | "width";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A rickshaw has `coupling`,
   * `leftShaft`, `rightShaft`, `seat`, `footboard`, `leftSpin` and
   * `rightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions and which rickshaw. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    "id" | "wheelDiameter" | "gripHeight" | "mass"
  > {
    /** Which read rickshaw; drawn from the seed when absent. */
    model?: Model;
  }
}
