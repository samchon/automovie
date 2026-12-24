import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createCrowdBarrierArchetype } from "../../../internal/street-fixtures/createCrowdBarrierArchetype";
import type { AutoMovieArchetypeObstacle } from "./AutoMovieArchetypeObstacle";

/** Public operations for Auto Movie Archetype Crowd Barrier. */
export namespace AutoMovieArchetypeCrowdBarrier {
  /**
   * A steel crowd barrier with feet, pickets and an accessible upper rail.
   *
   * The frame's drawn height, tube size and picket spacing place a grip on its
   * real upper rail. The object stands on Y = 0 and is approached from +Z.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed Resolves unspecified values.
   * @returns The model declaration with its physical inputs.

   */
  export function create(
    params: AutoMovieArchetypeCrowdBarrier.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrowdBarrier.Affordance,
    AutoMovieArchetypeObstacle.Dimension
  > {
    return createCrowdBarrierArchetype(params, seed);
  }

  /**
   * The affordance id `rail`: the barrier's top rail, its axis one tube radius
   * below `height`, a bar a hand grips in a power grip round the `tube`'s
   * diameter or a person leans on. It runs the barrier's `length` less one tube
   * at each end, framed at its middle with `+Y` up and `+X` along the rail; any
   * turn about it is the same grasp. The barrier is approached from `+Z`.
   */
  export type Affordance = "rail";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension = "height" | "length" | "mass" | "spacing" | "tube" | "foot" | "bottomRail" | "picket";

  /** The parts whose color an author may choose: the tubes. */
  export type Colored = "frame";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
}
