import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { DUMBBELL_KINDS } from "../../internal/load-models/DUMBBELL_KINDS";
import { DUMBBELL_UNITS } from "../../internal/load-models/DUMBBELL_UNITS";
import { createDumbbellArchetype } from "../../internal/load-models/createDumbbellArchetype";

/** Public operations for Auto Movie Archetype Dumbbell. */
export namespace AutoMovieArchetypeDumbbell {
  /**
   * A dumbbell: a short handle with a steel head at each end, held in one hand.
   *
   * It lies along `X` with the handle's middle at the origin. Each head is a
   * solid steel cylinder as thick as its own radius times `squat`, sized so the
   * two heads and the handle weigh the dumbbell's mass, so a heavier one is
   * larger. `grip` is the handle, taken from the `-Z` side.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Optional declaration seed.
   * @returns A dumbbell declaration.
   */
  export function create(
    params: AutoMovieArchetypeDumbbell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDumbbell.Affordance,
    AutoMovieArchetypeDumbbell.Dimension
  > {
    return createDumbbellArchetype(params, seed);
  }

  /**
   * The kinds of dumbbell: `fixed`, a fixed-weight dumbbell whose steel heads
   * grow with its mass.
   */
  export type Kind = "fixed";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = DUMBBELL_KINDS;


  /**
   * The affordance ids: `grip`, the handle between the heads, taken from the
   * `-Z` side.
   */
  export type Affordance = "grip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `handle`: the handle's length between the heads.
   * - `diameter`: the handle's thickness.
   * - `mass`: kilograms.
   * - `squat`: head thickness divided by head radius.
   */
  export type Dimension = "handle" | "diameter" | "mass" | "squat";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = DUMBBELL_UNITS;

  /** The parameters: the measured handle, mass and head proportions. */
  export interface IParams extends Record<Dimension, number> {
    readonly location: IAutoMovieCompilerLocation;
    /** Which dumbbell; `fixed` when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `dumbbell` when absent. */
    id?: string;
  }


}
