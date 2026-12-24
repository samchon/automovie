import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { TIGHTROPE_UNITS } from "../../internal/balance-apparatus/TIGHTROPE_UNITS";
import { createTightrope } from "../../internal/balance-apparatus/createTightrope";

/** Public operations for Auto Movie Archetype Tightrope. */
export namespace AutoMovieArchetypeTightrope {
  /**
   * A tightrope or slackline: a wire stretched level between two anchor posts.
   *
   * It stands on the floor with the middle of its span at the origin, the wire
   * along `X`. `bar` is the wire's middle, on its axis, `+Y` up: a walker
   * stands on it anywhere along its length (`lineWalk`, which also takes the
   * sag its load gives it).
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTightrope.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTightrope.Affordance,
    AutoMovieArchetypeTightrope.Dimension
  > {
    return createTightrope(params, seed);
  }

  /**
   * The affordance ids: `bar`, the wire's middle on its axis, `+Y` up, stood on
   * from above.
   */
  export type Affordance = "bar";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the wire above the floor.
   * - `span`: between the two posts, walked from end to end.
   * - `diameter`: the wire's thickness.
   * - `postRadius`: a post's radius.
   * - `overhang`: a post's head above the wire.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "span" | "diameter" | "postRadius" | "overhang" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TIGHTROPE_UNITS;

  /** Measurements of one specimen. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `tightrope` when absent. */
    id?: string;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;
}
