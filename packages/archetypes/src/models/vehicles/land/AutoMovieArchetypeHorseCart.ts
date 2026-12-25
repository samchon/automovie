import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { createHorseCartArchetype } from "../../../internal/wheeled-carriages/createHorseCartArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A two-wheeled cart drawn by one horse. */
export namespace AutoMovieArchetypeHorseCart {
  /**
   * Horse-drawn two-wheeled cart.
   *
   * The axle runs along `X` under the origin, below the seat. Two shafts reach
   * forward along `+Z` to the horse's tugs, and the traces hook to a single
   * tree as wide as the horse's barrel.
   *
   * @param params The model's id, which read cart and shafts, and any free
   *   dimension the author fixes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and wheels that roll.
   */
  export function create(
    params: AutoMovieArchetypeHorseCart.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHorseCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createHorseCartArchetype(params, seed);
  }

  /**
   * The read carts, each picked whole: `multiUse`, a multi-use cart, and
   * `dennettGig`, the Dennett gig.
   */
  export type Model = "multiUse" | "dennettGig";

  /**
   * The cart's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it. Supply heart girth separately from height.
   */
  export type Dimension =
    | "clearance"
    | "girth"
    | "saddleBehind"
    | "terretX"
    | "terretHeight"
    | "tugHeight"
    | "draftHeight"
    | "buttockLength"
    | "halfWidthPerGirth"
    | "lineGripHeight"
    | "lineGripAhead"
    | "mass"
    | "seatHeight"
    | "shaftLength"
    | "singleTreeAhead"
    | "track"
    | "wheelDiameter"
    | "withersHeight"
    | "floorBoard"
    | "floorBehind"
    | "seatAhead"
    | "benchDepth"
    | "cushion"
    | "shaftDiameter"
    | "cushionInset"
    | "hubGap"
    | "dashHeight"
    | "dashDepth"
    | "stayDiameter"
    | AutoMovieArchetypeCart.WheelDimension;

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A horse cart has `coupling`,
   * `seat`, `footboard`, `leftSpin`, `rightSpin`, `leftTrace`, `rightTrace`,
   * `leftLineGrip` and `rightLineGrip`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions, which cart and which shafts. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    "location" | "measurements" | "id" | "colors" | "spokes" | Dimension
  > {
    /**
     * Which read cart, whose own sizes stay, or a `specimen` of the author's
     * `wheelDiameter`, `track` and `shaftLength` or `clearance`; drawn from the
     * seed when absent, with a clearance fixed from those without read shafts.
     */
    model?: Model | "specimen";

    /** Which read shafts, for `multiUse`; drawn from the seed when absent. */
    shaft?: AutoMovieArchetypeCart.Shaft;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>({
      multiUse: true,
      dennettGig: true,
    }),
  } as const;
}
