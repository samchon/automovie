import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PLYO_BOX_UNITS } from "../../internal/training-apparatus/PLYO_BOX_UNITS";
import { createPlyoBoxArchetype } from "../../internal/training-apparatus/createPlyoBoxArchetype";
import { kindsOf } from "../../internal/authored-measures/kindsOf";

/** Constructs the plyo box archetype from its recipe. */
export namespace AutoMovieArchetypePlyoBox {
  /**
   * A plyometric box: a closed wooden box stepped or jumped onto.
   *
   * It stands on the floor with the middle of its footprint at the origin, four
   * boards round a lid and a bottom. `surface` is its top.
   *
   * @param params The box's three sizes, its boards and its mass.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({ wood: true });

  /** The affordance ids: `surface`, the top. */
  export type Affordance = "surface";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `width`: along `X`.
   * - `depth`: along `Z`.
   * - `mass`: kilograms.
   * - `board`: how thick its boards are.
   */
  export type Dimension = "height" | "width" | "depth" | "mass" | "board";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PLYO_BOX_UNITS;

  /** Where the box is declared, its sizes and its mass. */
  export interface IParams extends Record<Exclude<Dimension, "board">, number> {
    location: IAutoMovieCompilerLocation;

    /** Thickness of the boards, metres; 3/4 inch when absent. */
    board?: number;

    /** Which box. There is one kind, so nothing depends on it. */
    kind?: Kind;

    /** The model's id, unique in a scene; `plyoBox` when absent. */
    id?: string;
  }

  /** Explicit measurements only. */
  export const BANDS = { wood: {} } as const;
}
