import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createCarriageArchetype } from "../../../internal/wheeled-carriages/createCarriageArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A closed horse-drawn carriage, a brougham. */
export namespace AutoMovieArchetypeCarriage {
  /**
   * Enclosed passenger carriage.
   *
   * A closed body with a seat stands between the rear wheels behind the box.
   * Each side has a hinged door, and the pole turns with the front axle.
   *
   * @param params The model's id, which read brougham, and any free dimension
   *   the author fixes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and, for drawn kinds, running gear.
   */
  export function create(
    params: AutoMovieArchetypeCarriage.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCarriage.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createCarriageArchetype(params, seed);
  }

  /**
   * The read broughams, each picked whole: `brewster`, Brewster's,
   * `minerStevens`, Miner and Stevens', and `peters`, Peters'.
   */
  export type Model = "brewster" | "minerStevens" | "peters";

  /**
   * The carriage's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "boxHeight"
    | "doorHeight"
    | "doorWidth"
    | "floorHeight"
    | "frontWheelDiameter"
    | "height"
    | "length"
    | "lineGripAhead"
    | "lineGripHeight"
    | "lineGripSpacing"
    | "mass"
    | "poleLength"
    | "seatHeight"
    | "wheelDiameter"
    | "wheelbase"
    | "width";

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A carriage has `box`, `coupling`,
   * `drawbarPitch`, `frontAxle`, `frontLeftSpin`, `frontRightSpin`,
   * `rearLeftSpin`, `rearRightSpin`, `leftDoor`, `rightDoor`, `leftAperture`,
   * `rightAperture`, `leftLineGrip`, `rightLineGrip` and `seat`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions and which brougham. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    | "location"
    | "measurements"
    | "id"
    | Exclude<
        Dimension,
        "frontWheelDiameter" | "height" | "length" | "wheelDiameter" | "width"
      >
  > {
    /** Which read brougham; drawn from the seed when absent. */
    model?: Model;
  }
}
