import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createWalkerArchetype } from "../../../internal/mobility-aid-geometry/createWalkerArchetype";
import { type AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";

/** Public operations for Auto Movie Archetype Walker. */
export namespace AutoMovieArchetypeWalker {
  /**
   * A walking frame on two front wheels and two rear feet with a paired hand-grip and a central floor
   * reference.
   *
   * @param params Source, model selection and measurements in metres and kilograms.
   * @param seed Stream for open choices and adjustable heights.
   * @returns A model declaration with support and handle sites.
   */
  export function create(
    params: AutoMovieArchetypeWalker.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWalker.Affordance,
    AutoMovieArchetypeWalker.Dimension
  > {
    return createWalkerArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeMobilityAid.Dimension;

  /**
   * The affordance ids. The frame stands on four legs with its open back toward
   * `-Z`, where the user stands, and its front bar on `+Z`:
   *
   * - `leftGrip`, `rightGrip`: the side rails' tops on `+X` and `-X` at the
   *   handle `height`, handles the hands hold in a power grip round the tube's
   *   `diameter`. Each joins the front and rear tubes, framed at its middle with `+Y`
   *   up and `+X` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the floor reference at the model's origin, between the legs, a
   *   surface whose `+Y` points down onto the floor.
   */
  export type Affordance = "leftGrip" | "rightGrip" | "tip";

  /** The admitted settings and optional model ID. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    height?: number;
    depth: number;
    diameter: number;
    wheelWidth: number;
    model?: AutoMovieArchetypeMobilityAid.Model;
  }
}
