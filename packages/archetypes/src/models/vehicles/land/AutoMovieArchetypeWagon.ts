import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createWagonArchetype } from "../../../internal/wheeled-carriages/createWagonArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A four-wheeled wagon, after the United States Army's six-mule wagon. */
export namespace AutoMovieArchetypeWagon {
  /**
   * Four-wheeled wagon.
   *
   * The rear axle runs along `X` under the origin. The tongue turns with the
   * front axle, and an open body of boards stands over both axles.
   *
   * @param params The model's id and any free dimension the author fixes.
   * @param seed Draws every dimension left free; absent, the middle of each
   *   band.
   * @returns The model with its contact sites, or a finding for each refused
   *   value.
   */
  export function create(
    params: AutoMovieArchetypeWagon.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeWagon.Affordance,
    AutoMovieArchetypeWagon.Dimension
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
    | "width";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A wagon has `bed`,
   * `coupling`, `drawbarPitch`, `frontAxle`, `frontLeftSpin`, `frontRightSpin`,
   * `rearLeftSpin` and `rearRightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /**
   * The model's scene id and overrides of the dimensions picked here, each as
   * `AutoMovieArchetypeCart.IParams` documents it.
   */
  export type IParams = Pick<
    AutoMovieArchetypeCart.IParams,
    | "id"
    | "frontWheelDiameter"
    | "wheelDiameter"
    | "track"
    | "wheelbase"
    | "poleLength"
    | "length"
    | "width"
    | "bedDepth"
    | "mass"
  >;
}
