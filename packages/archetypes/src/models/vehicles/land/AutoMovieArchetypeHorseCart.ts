import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCartPart } from "../../../internal/part-templates/land/declareCartPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CART_MODELS } from "../../../internal/wheeled-carriages/CART_MODELS";
import { createHorseCartArchetype } from "../../../internal/wheeled-carriages/createHorseCartArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A two-wheeled cart drawn by one horse, or another animal in a harness. */
export namespace AutoMovieArchetypeHorseCart {
  /**
   * Horse-drawn two-wheeled cart.
   *
   * The axle runs along `X` under the origin, below the seat. Two shafts reach
   * forward along `+Z` to the animal's tugs, and the traces hook to a single
   * tree as wide as the animal's barrel.
   *
   * @param params The model's id, the animal, which read cart and shafts, and any
   *   free dimension the author fixes.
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
  export type Model = keyof typeof CART_MODELS.figures.cart;

  /**
   * The cart's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it. The `animal` gives its own.
   */
  export type Dimension =
    | "clearance"
    | "lineGripHeight"
    | "lineGripAhead"
    | "mass"
    | "seatHeight"
    | "shaftLength"
    | "singleTreeAhead"
    | "track"
    | "wheelDiameter"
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

  /** The model's id, its animal, its free dimensions, which cart and which shafts. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    "detail" | "location" | "measurements" | "animal" | "id" | "colors" | "spokes" | Dimension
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
    model: kindsOf<Model>(CART_MODELS.figures.cart),
  } as const;

  /** Reference draught animal and cart measurements in metres and kilograms. */
  export const REFERENCE = {
    animal: {
      affordances: [
        { id: "withers", frame: { translation: { x: 0, y: 1.6, z: 0 } } },
        { id: "buttock", frame: { translation: { x: 0, y: 1.05, z: -1.72 } } },
        {
          id: "leftTug",
          frame: { translation: { x: 0.24, y: 1.12, z: -0.45 } },
        },
        {
          id: "leftTerret",
          frame: { translation: { x: 0.08, y: 1.54, z: -0.45 } },
        },
        {
          id: "leftDraft",
          frame: { translation: { x: 0.2, y: 1.016, z: 0.05 } },
        },
      ],
      dimensions: { withersHeight: 1.6 },
    },
    mass: 98,
    seatHeight: 1.2954,
    lineGripHeight: 1.55,
    lineGripAhead: 0.35,
    singleTreeAhead: 0.9,
    measurements: { dennettGig: { track: 1.45 } },
  } as const;

  /** Parameters of a horse cart's part: its read cart, shafts, animal, fittings and stated sizes. */
  export interface IPartParams
    extends Pick<AutoMovieArchetypeCart.PartSizes, Dimension>,
      AutoMovieArchetypeCart.IPartFittings {
    readonly model?: Model | "specimen";
    readonly shaft?: AutoMovieArchetypeCart.Shaft;
    readonly animal?: AutoMovieArchetypeCart.IAnimal;
  }

  /** Declare a two-wheeled horse cart as a part with spoked wheels and harness shafts. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCartPart({ ...params, kind: "cart" });
  }
}
