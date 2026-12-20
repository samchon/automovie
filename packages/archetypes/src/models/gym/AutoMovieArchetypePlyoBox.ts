import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit } from "@automovie/interface";

import { PLYO_BOX_UNITS } from "../../internal/training-apparatus/PLYO_BOX_UNITS";
import { createPlyoBoxArchetype } from "../../internal/training-apparatus/createPlyoBoxArchetype";

/** Constructs the plyo box archetype from its recipe. */
export namespace AutoMovieArchetypePlyoBox {
  /**
   * A plyometric box: a closed wooden box stepped or jumped onto.
   *
   * It stands on the floor with the middle of its footprint at the origin.
   * `surface` is its top.
   *
   *
   * @param params Measurements and source for this specimen.
   * @param seed Selects remaining catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePlyoBox.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePlyoBox.Affordance,
    AutoMovieArchetypePlyoBox.Dimension
  > {
    return createPlyoBoxArchetype(params, seed);
  }

  /** The kinds of box: `wood`, a closed wooden plyometric box. */
  export type Kind = "wood";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["wood"];

  /** The affordance ids: `surface`, the top. */
  export type Affordance = "surface";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `width`: along `X`.
   * - `depth`: along `Z`.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "width" | "depth" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PLYO_BOX_UNITS;

  /** Installed dimensions within the 20-to-30-inch training envelope. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    /** Which box; `wood` when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `plyoBox` when absent. */
    id?: string;
  }

  /** Explicit measurements only. */
  export const BANDS = { wood: {} } as const;
}
