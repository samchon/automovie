import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { DumbbellRecipe } from "../internal/load-models/DumbbellRecipe";

import { createDumbbellArchetype } from "../internal/load-models/createDumbbellArchetype";

/** Public operations for Auto Movie Archetype Dumbbell. */
export namespace AutoMovieArchetypeDumbbell {
  /**
   * A dumbbell: a short handle with a steel head at each end, held in one hand.
   *
   * It lies along `X` with the handle's middle at the origin. Each head is a
   * solid steel cylinder as thick as its own radius times `SQUAT`, sized so the
   * two heads and the handle weigh the dumbbell's mass, so a heavier one is
   * larger. `grip` is the handle, taken from the `-Z` side.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The dumbbell.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeDumbbell.IParams,
    seed?: number,
  ): AutoMovieArchetype<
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
  export const KINDS: readonly Kind[] = DumbbellRecipe.KINDS;

  /** A head's thickness in its own radii. An estimate, not read at a source. */
  export const SQUAT: number = DumbbellRecipe.SQUAT;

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
   */
  export type Dimension = "handle" | "diameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = DumbbellRecipe.UNITS;

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which dumbbell; `fixed` when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `dumbbell` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = DumbbellRecipe.BANDS;
}
