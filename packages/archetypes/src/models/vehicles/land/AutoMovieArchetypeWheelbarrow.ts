import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareWheelbarrowPart } from "../../../internal/part-templates/land/declareWheelbarrowPart";

import { createWheelbarrowArchetype } from "../../../internal/wheeled-carriages/createWheelbarrowArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A wheelbarrow pushed by hand. */
export namespace AutoMovieArchetypeWheelbarrow {
  /**
   * Wheelbarrow.
   *
   * A tray that opens upward, over one front wheel and two legs, with two handles
   * reaching back to `-Z`. It rests on its wheel and legs, and the wheel rolls.
   *
   * @param params The model's id and any dimension the author states. One left out
   *   takes a published barrow's.
   * @param seed Not needed: no size is drawn from a range.
   * @returns A declaration with contact sites and the wheel's joint.
   */
  export function create(
    params: AutoMovieArchetypeWheelbarrow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWheelbarrow.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createWheelbarrowArchetype(params, seed);
  }

  /**
   * The wheelbarrow's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "frameTube"
    | "frameWall"
    | "frameWidth"
    | "gripDiameter"
    | "gripLength"
    | "handleHeight"
    | "handleSpacing"
    | "length"
    | "mass"
    | "rimWidth"
    | "sheet"
    | "trayBehind"
    | "trayDepth"
    | "trayFloorLength"
    | "trayFloorWidth"
    | "trayHeight"
    | "trayLength"
    | "trayNose"
    | "tyreDepth"
    | "wheelDiameter"
    | "wheelRoom"
    | "wheelWidth"
    | "width";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A wheelbarrow has the handgrips
   * `leftGrip` and `rightGrip`, the tray's `load` and the wheel's
   * `wheelSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /**
   * The model's scene id and overrides of the dimensions picked here, each as
   * `AutoMovieArchetypeCart.IParams` documents it.
   */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    "detail" | "location" | "id" | "colors" | Dimension
  >;

  /** Reference handle measurements in metres. */
  export const REFERENCE = {
    handleHeight: 0.62,
    handleSpacing: 0.59,
    gripDiameter: 0.038,
  } as const;

  /** Parameters of a wheelbarrow's part: its colors, drawings and stated sizes. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<AutoMovieArchetypeCart.Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a wheelbarrow as a part with one front rolling wheel, two grips and a tray floor. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWheelbarrowPart(params);
  }
}
