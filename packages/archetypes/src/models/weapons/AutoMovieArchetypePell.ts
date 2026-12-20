import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PELL_UNITS } from "../../internal/stage-prop-geometry/PELL_UNITS";
import { createPellArchetype } from "../../internal/stage-prop-geometry/createPellArchetype";

/** Public operations for Auto Movie Archetype Pell. */
export namespace AutoMovieArchetypePell {
  /**
   * A pell: the upright post a swordsman strikes in solo drill.
   *
   * The post stands on the ground at the origin. `target` is its `+Z` side, the
   * face a drill's cuts and thrusts are aimed at, as wide as the post and as
   * high; a site on it names a height, so a cut to the head and a cut to the
   * leg are two sites of one contact. `top` is the post's upper end.
   *
   * @param params Source location, authored dimensions and optional id.
   * @param seed Optional compiler seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePell.Affordance,
    AutoMovieArchetypePell.Dimension
  > {
    return createPellArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `target`: the post's `+Z` side, facing the striker; its width is the post's
   *   thickness and its depth the post's height.
   * - `top`: the upper end, facing up.
   */
  export type Affordance = "target" | "top";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the post above the ground.
   * - `diameter`: the post's thickness.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "diameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PELL_UNITS;

  /** Source location, author-supplied dimensions and optional id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `pell` when absent. */
    id?: string;
  }
}
