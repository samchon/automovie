import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCartPart } from "../../../internal/part-templates/land/declareCartPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CART_MODELS } from "../../../internal/wheeled-carriages/CART_MODELS";
import { createCarriageArchetype } from "../../../internal/wheeled-carriages/createCarriageArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A closed horse-drawn carriage, a brougham. */
export namespace AutoMovieArchetypeCarriage {
  /**
   * Enclosed passenger carriage.
   *
   * A closed body with a seat hangs on irons ahead of the rear axle and behind the
   * circle in which the front wheels turn, over which the driver's box stands.
   * Each side has a hinged door with a window, and the pole turns with the front
   * axle.
   *
   * @param params The model's id, which read brougham, and any free dimension
   *   the author fixes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and wheels that roll.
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
  export type Model = keyof typeof CART_MODELS.figures.carriage;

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
    | "width"
    | "frontLock"
    | "doorSwing"
    | "poleDiameter"
    | "poleHitch"
    | "houndDiameter"
    | "turnGap"
    | "wall"
    | "board"
    | "hubGap"
    | "axleGap"
    | "benchDepth"
    | "benchGap"
    | "backHeight"
    | "pillar"
    | "stile"
    | "sillHeight"
    | "pane"
    | "boxRise"
    | "boxDepth"
    | "footDrop"
    | "footboard"
    | "postDiameter"
    | "ironDiameter"
    | AutoMovieArchetypeCart.WheelDimension;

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
    | "detail"
    | "location"
    | "measurements"
    | "id"
    | "colors"
    | "spokes"
    | Dimension
  > {
    /**
     * Which read brougham, whose own sizes stay, or a `specimen` of the author's
     * overall sizes, wheelbase and wheels; drawn from the seed when absent.
     */
    model?: Model | "specimen";
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(CART_MODELS.figures.carriage),
  } as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 500,
    poleLength: 2.8,
    floorHeight: 0.55,
    seatHeight: 0.95,
    boxHeight: 1.6,
    doorWidth: 0.6,
    doorHeight: 1.2,
    lineGripHeight: 1.84,
    lineGripAhead: 0.525,
    lineGripSpacing: 0.2,
    measurements: { peters: { wheelbase: 2.4 } },
  } as const;

  /** Parameters of an enclosed carriage's part: its read brougham, fittings and stated sizes. */
  export interface IPartParams
    extends Pick<AutoMovieArchetypeCart.PartSizes, Dimension>,
      AutoMovieArchetypeCart.IPartFittings {
    readonly model?: Model | "specimen";
  }

  /** Declare an enclosed carriage as a part with steerable front axle, spoked wheels and side doors. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCartPart({ ...params, kind: "carriage" });
  }
}
