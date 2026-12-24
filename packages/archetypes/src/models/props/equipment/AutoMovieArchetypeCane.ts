import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CANE_COLORS } from "../../../internal/mobility-aid-geometry/CANE_COLORS";
import { createCaneArchetype } from "../../../internal/mobility-aid-geometry/createCaneArchetype";
import { type AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";

/** Declares a walking cane with an offset handle. */
export namespace AutoMovieArchetypeCane {
  /**
   * An offset walking cane with a handle over its shaft and a downward floor
   * tip.
   *
   * @param params Source, model selection and measurements in metres and kilograms.
   * @param seed Stream for open choices and adjustable heights.
   * @returns A model declaration with support and handle sites.
   */
  export function create(
    params: AutoMovieArchetypeCane.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCane.Affordance,
    AutoMovieArchetypeCane.Dimension
  > {
    return createCaneArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeMobilityAid.Dimension;

  /**
   * The affordance ids. The cane stands on its tip with the shaft up `+Y` and
   * its offset handle reaching toward `+Z`:
   *
   * - `grip`: the handle across the shaft's top at the cane's `height`, a handle
   *   one hand holds in a power grip round the handle's `handleDiameter`. Its frame
   *   sits at the handle's middle with `+Y` up and `+X` along `+Z`; any turn
   *   about it is the same grasp.
   * - `tip`: the floor tip under the model's origin, a surface whose `+Y` points
   *   down onto the floor and whose `+X` runs along `+X`.
   */
  export type Affordance = "grip" | "tip";

  /** What has a color of its own: the `shaft` and the `handle`. */
  export type Colored = "shaft" | "handle";

  /** The authored colors of a cane whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CANE_COLORS;

  /** One maker's cane, or an author's own by `sizes`. */
  export type IParams = IPublishedParams | ISpecimenParams;

  /** What both canes take from the author. */
  export interface IHandleParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    handleLength: number;
    handleDiameter: number;
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The published cane, of its maker's shaft, at one height. */
  export interface IPublishedParams extends IHandleParams {
    sizes?: "published";
    height?: number;
  }

  /** A cane of the author's height and shaft. */
  export interface ISpecimenParams extends IHandleParams {
    sizes: "specimen";
    height: number;

    /** The shaft's diameter. */
    diameter: number;
  }
}
