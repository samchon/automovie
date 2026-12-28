import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCartPart } from "../../../internal/part-templates/land/declareCartPart";

import { createWagonArchetype } from "../../../internal/wheeled-carriages/createWagonArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A four-wheeled wagon, after the United States Army's six-mule wagon. */
export namespace AutoMovieArchetypeWagon {
  /**
   * Four-wheeled wagon.
   *
   * The rear axle runs along `X` under the origin. The tongue turns with the
   * front axle until a wheel comes beside the body, and an open body of boards
   * lies on a bolster over each axle.
   *
   * @param params The model's id and any free dimension the author fixes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and wheels that roll.
   */
  export function create(
    params: AutoMovieArchetypeWagon.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWagon.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createWagonArchetype(params, seed);
  }

  /**
   * The wagon's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "bedDepth"
    | "frontWheelDiameter"
    | "length"
    | "mass"
    | "poleLength"
    | "track"
    | "wheelDiameter"
    | "wheelbase"
    | "width"
    | "board"
    | "tongueHeight"
    | "bedRise"
    | "floorBoard"
    | "bolsterDepth"
    | "poleDiameter"
    | "poleHitch"
    | "houndDiameter"
    | "turnGap"
    | AutoMovieArchetypeCart.WheelDimension;

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A wagon has `bed`,
   * `coupling`, `drawbarPitch`, `frontAxle`, `frontLeftSpin`, `frontRightSpin`,
   * `rearLeftSpin` and `rearRightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /**
   * The model's scene id, how many spokes its wheels have and overrides of its
   * dimensions; the Army's wagon has the others.
   */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    "detail" | "location" | "id" | "colors" | "spokes" | Dimension
  >;

  /** Parameters of a wagon's part: its fittings and stated sizes. */
  export interface IPartParams
    extends Pick<AutoMovieArchetypeCart.PartSizes, Dimension>,
      AutoMovieArchetypeCart.IPartFittings {}

  /** Declare a four-wheeled wagon as a part with steerable front bolster, drawbar and spoked wheels. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCartPart({ ...params, kind: "wagon" });
  }
}
