import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { BALANCE_POLE_UNITS } from "../../internal/balance-apparatus/BALANCE_POLE_UNITS";
import { createBalancePole } from "../../internal/balance-apparatus/createBalancePole";

/** Public operations for Auto Movie Archetype Balance Pole. */
export namespace AutoMovieArchetypeBalancePole {
  /**
   * A wire walker's balancing pole: a long, heavy rod held across the body.
   *
   * Its middle is at the origin, the pole along `X`. `leftGrip` and `rightGrip`
   * lie `grip` apart about the middle, `+Y` up: the hands take them from above,
   * the left at `+X`.
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBalancePole.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBalancePole.Affordance,
    AutoMovieArchetypeBalancePole.Dimension
  > {
    return createBalancePole(params, seed);
  }

  /** The affordance ids: `leftGrip` and `rightGrip`, `+Y` up, held from above. */
  export type Affordance = "leftGrip" | "rightGrip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: end to end.
   * - `diameter`: the rod's thickness.
   * - `grip`: between the two grips.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "grip" | "hand" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BALANCE_POLE_UNITS;

  /** Measurements of one specimen. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `balancePole` when absent. */
    id?: string;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;
}
