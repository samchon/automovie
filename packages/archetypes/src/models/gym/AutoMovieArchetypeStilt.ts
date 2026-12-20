import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { STILT_UNITS } from "../../internal/balance-apparatus/STILT_UNITS";
import { createStilt } from "../../internal/balance-apparatus/createStilt";

/** Public operations for Auto Movie Archetype Stilt. */
export namespace AutoMovieArchetypeStilt {
  /**
   * A walking stilt: a foot platform strapped under the foot on an upright pole
   * that ends in a rubber tip.
   *
   * It stands on its tip at the origin, the pole along `Y`. `foot` is the
   * platform's top at the pole's head, `+Y` up, `+Z` the toes' way: the sole
   * stands there. `tip` is the pole's foot on the floor.
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeStilt.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStilt.Affordance,
    AutoMovieArchetypeStilt.Dimension
  > {
    return createStilt(params, seed);
  }

  /**
   * The affordance ids: `foot`, the platform's top; `tip`, the pole's foot on
   * the floor.
   */
  export type Affordance = "foot" | "tip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the platform's top above the tip.
   * - `length`: the platform's, heel to toe.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "length" | "width" | "platform" | "poleDiameter" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = STILT_UNITS;

  /** Measurements of one specimen. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `stilt` when absent. */
    id?: string;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;
}
