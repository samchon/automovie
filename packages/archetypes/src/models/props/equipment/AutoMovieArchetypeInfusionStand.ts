import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createInfusionStandArchetype } from "../../../internal/mobility-aid-geometry/createInfusionStandArchetype";
import { type AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";

/** Public operations for Auto Movie Archetype Infusion Stand. */
export namespace AutoMovieArchetypeInfusionStand {
  /**
   * A mobile infusion stand with a tube grip and a top bag hook.
   *
   * @param params Source, model selection and measurements in metres and kilograms.
   * @param seed Stream for open choices and adjustable heights.
   * @returns A model declaration with support and handle sites.
   */
  export function create(
    params: AutoMovieArchetypeInfusionStand.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInfusionStand.Affordance,
    AutoMovieArchetypeInfusionStand.Dimension
  > {
    return createInfusionStandArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeMobilityAid.Dimension;

  /**
   * The affordance ids. The stand rolls on five castors with its tube up `+Y`:
   *
   * - `grip`: the outer tube above the leg hub, a handle one hand holds in a
   *   power grip round the tube's `diameter` to push the stand, the outer
   *   tube's length long. Its frame sits on the axis at the tube's middle, with
   *   `+X` up the tube and `+Y` toward `-Z`; any turn about it is the same
   *   grasp.
   * - `hook`: the top of the inner tube at the stand's `height`, an unrotated
   *   frame with `+Y` up, where an infusion bag hangs.
   * - `tip`: the floor reference at the model's origin under the hub, a surface
   *   whose `+Y` points down onto the floor.
   */
  export type Affordance = "grip" | "hook" | "tip";

  /** The admitted settings and optional model ID. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    height?: number;
  }
}
