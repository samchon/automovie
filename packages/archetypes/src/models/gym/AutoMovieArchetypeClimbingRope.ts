import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { CLIMBING_ROPE_UNITS } from "../../internal/suspended-apparatus/CLIMBING_ROPE_UNITS";
import { createClimbingRope } from "../../internal/suspended-apparatus/createClimbingRope";

/** Public operations for Auto Movie Archetype Climbing Rope. */
export namespace AutoMovieArchetypeClimbingRope {
  /**
   * A climbing rope hanging from an overhead anchor, as in a gym or from a
   * hovering helicopter's boom.
   *
   * It hangs above the origin along `+Y`, its anchor `anchor` metres up and its
   * free end `length` below that, with no slack allowed below the floor. `line` is the rope's middle on its axis, its `+X`
   * along the rope pointing up to the anchor, with the rope's length and
   * radius: a climber grips and locks the feet anywhere along it, and a swinger
   * hangs from it about the anchor.
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeClimbingRope.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeClimbingRope.Affordance,
    AutoMovieArchetypeClimbingRope.Dimension
  > {
    return createClimbingRope(params, seed);
  }

  /**
   * The affordance ids: `line`, the rope's middle on its axis, `+X` up the
   * rope.
   */
  export type Affordance = "line";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `anchor`: the anchor above the floor.
   * - `length`: the rope below the anchor, at most the anchor's height.
   * - `diameter`: the rope's thickness.
   * - `mass`: the rope's, kilograms.
   */
  export type Dimension = "anchor" | "length" | "diameter" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CLIMBING_ROPE_UNITS;

  /** Measurements of one specimen. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `climbingRope` when absent. */
    id?: string;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;
}
