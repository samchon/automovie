import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareShoppingTrolleyPart } from "../../../internal/part-templates/land/declareShoppingTrolleyPart";

import { createShoppingTrolleyArchetype } from "../../../internal/wheeled-carriages/createShoppingTrolleyArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A shopping trolley pushed by hand. */
export namespace AutoMovieArchetypeShoppingTrolley {
  /**
   * Shopping trolley.
   *
   * A wire basket on four castors, pushed by the one bar across its back at `-Z`.
   * Each castor turns about its pin to follow the way it is pushed, and its wheel
   * rolls.
   *
   * @param params The model's id, which castors, and any dimension the author
   *   states. One left out takes a published trolley's.
   * @param seed Required while the castors' diameter is left open.
   * @returns A declaration with contact sites and the castors' joints.
   */
  export function create(
    params: AutoMovieArchetypeShoppingTrolley.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShoppingTrolley.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createShoppingTrolleyArchetype(params, seed);
  }

  /**
   * The trolley's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "basketDepth"
    | "castorInset"
    | "castorLeg"
    | "castorRise"
    | "castorSetback"
    | "castorTrail"
    | "castorWidth"
    | "frameTube"
    | "gripDiameter"
    | "handleHeight"
    | "handleSpacing"
    | "length"
    | "mass"
    | "rearGap"
    | "rimDrop"
    | "wheelDiameter"
    | "width"
    | "wire"
    | "wirePitch";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A trolley has the push bar's
   * `handle`, `leftGrip` and `rightGrip`, the basket's `load` and its
   * castors' swivels and spins.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions and which castors. */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    "detail" | "location" | "id" | "colors" | "castor" | "rearCastors" | Exclude<Dimension, "wheelDiameter">
  >;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 1.15,
    width: 0.61,
    handleHeight: 1,
    handleSpacing: 0.61,
    gripDiameter: 0.03,
    mass: 23,
  } as const;

  /** How many wires cross a trolley's basket in each direction. */
  export interface IWires {
    /**
     * Wires side by side across the width.
     *
     * @type uint32
     * @minimum 2
     */
    readonly across: number;

    /**
     * Wires side by side along the length.
     *
     * @type uint32
     * @minimum 2
     */
    readonly along: number;

    /**
     * Wires up the sides, counting the floor's edge wire.
     *
     * @type uint32
     * @minimum 2
     */
    readonly up: number;
  }

  /** Parameters of a shopping trolley's part: its castors, wires, colors and stated sizes. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly castor?: AutoMovieArchetypeCart.IParams["castor"];
    readonly rearCastors?: AutoMovieArchetypeCart.IParams["rearCastors"];
    readonly wires?: Partial<IWires>;
    readonly colors?: Readonly<Partial<Record<AutoMovieArchetypeCart.Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a shopping trolley as a part with rolling castors, push-bar grips and basket floor. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShoppingTrolleyPart(params);
  }
}
