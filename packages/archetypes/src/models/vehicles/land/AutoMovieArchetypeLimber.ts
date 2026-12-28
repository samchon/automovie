import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCartPart } from "../../../internal/part-templates/land/declareCartPart";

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
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and wheels that roll.
   */
  export function create(
    params: AutoMovieArchetypeLimber.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLimber.Affordance,
    AutoMovieArchetypeCart.Dimension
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
    | "wheelDiameter"
    | "board"
    | "chestLength"
    | "chestWidth"
    | "chestDepth"
    | "frameRear"
    | "pintleHeight"
    | "frameWidth"
    | "frameHeight"
    | "poleDiameter"
    | "pintleLength"
    | "pintleHook"
    | "pintleDiameter"
    | AutoMovieArchetypeCart.WheelDimension;

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A limber has `coupling`,
   * `chest`, `seat`, `load`, `pintle`, `leftSpin` and `rightSpin`; its `load` is
   * the floor inside the chest.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /**
   * The model's scene id, how many spokes its wheels have and overrides of its
   * dimensions; the manual's limber has the others.
   */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    "detail" | "location" | "id" | "colors" | "spokes" | Dimension
  >;

  /** Parameters of a limber's part: its fittings and stated sizes. */
  export interface IPartParams
    extends Pick<AutoMovieArchetypeCart.PartSizes, Dimension>,
      AutoMovieArchetypeCart.IPartFittings {}

  /** Declare a two-wheeled towing limber as a part with hinged ammunition chest and spoked wheels. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCartPart({ ...params, kind: "limber" });
  }
}
