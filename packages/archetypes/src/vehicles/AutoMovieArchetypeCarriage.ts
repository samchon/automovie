import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";
import { buildCartCarriage } from "../internal/wheeled-carriages/buildCartCarriage";
import { buildCartConstruction } from "../internal/wheeled-carriages/buildCartConstruction";

/** Canonical producer and authoring contract for Carriage. */
export namespace AutoMovieArchetypeCarriage {
  /**
   * Enclosed passenger carriage.
   *
   * The front axle steers the forward pole and the doors articulate
   * independently. The interior seat and side apertures serve boarding.
   *
   * @param params The scene identity and the dimensions and catalogue choices
   *   this carrier admits.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeCarriage.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCarriage.Affordance,
    AutoMovieArchetypeCarriage.Dimension
  > {
    return buildCartConstruction("carriage", params, seed, buildCartCarriage);
  }

  /**
   * The read broughams, each picked whole: `brewster`, Brewster's,
   * `minerStevens`, Miner and Stevens', and `peters`, Peters'.
   */
  export type Model = "brewster" | "minerStevens" | "peters";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "frontWheelDiameter"
    | "height"
    | "length"
    | "mass"
    | "wheelDiameter"
    | "wheelbase"
    | "width";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. This producer builds `box`,
   * `coupling`, `drawbarPitch`, `frontAxle`, `frontLeftSpin`, `frontRightSpin`,
   * `rearLeftSpin`, `rearRightSpin`, `leftDoor`, `rightDoor`, `leftAperture`,
   * `rightAperture` and `seat`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    "id" | "wheelbase" | "mass"
  > {
    /** A model from this form's catalogue. */
    model?: Model;
  }
}
