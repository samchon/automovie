import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createCaneArchetype } from "../../../internal/mobility-aid-geometry/createCaneArchetype";
import { type AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";

/** Public operations for Auto Movie Archetype Cane. */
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

  /** The admitted settings and optional model ID. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    height?: number;
    handleLength: number;
    handleDiameter: number;
    mass: number;
  }
}
