import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { PARALLEL_BARS_BANDS } from "../../internal/suspended-apparatus/PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_UNITS } from "../../internal/suspended-apparatus/PARALLEL_BARS_UNITS";
import { createParallelBarsArchetype } from "../../internal/suspended-apparatus/createParallelBarsArchetype";

/** Constructs the parallel bars archetype from its recipe. */
export namespace AutoMovieArchetypeParallelBars {
  /**
   * The kinds of bars:
   *
   * - `dipStation`: a gym's dip station.
   * - `parallelBars`: gymnastics' parallel bars.
   */
  export type Kind = "dipStation" | "parallelBars";

  /**
   * The affordance ids:
   *
   * - `barLeft`: the bar on `+X`, its middle on its axis, `+Y` up.
   * - `barRight`: the bar on `-X`.
   */
  export type Affordance = "barLeft" | "barRight";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bars' axes above the floor. `top` measures the upper edge.
   * - `length`: each bar's.
   * - `spacing`: between the two bars' axes.
   * - `diameter`: the lateral grip width. `rise` measures the vertical section.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "length" | "spacing" | "diameter" | "mass" | "rise" | "posts" | "upright" | "top";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    location: IAutoMovieCompilerLocation;
    id?: string;
    mass: number;
    /** Centre distance of the two rails and radius of each post in metres. */
    spacing: number;
    upright: number;
  } & (
    | { kind: "parallelBars" }
    | {
        kind: "dipStation";
        /** Round rail diameter, axis height, length and post centre distance in metres. */
        diameter: number;
        height: number;
        length: number;
        posts: number;
      }
  );

  /**
   * Two level bars side by side to bear on with the hands: gymnastics' parallel
   * bars or a gym's dip station.
   *
   * They stand on the floor with the middle of their footprint at the origin,
   * the bars along `Z`, one on each side of `X`. `barLeft` (on `+X`) and
   * `barRight` are the bars' middles, on their axes, with `+Y` up.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Selects any free catalogue dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeParallelBars.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeParallelBars.Affordance,
    AutoMovieArchetypeParallelBars.Dimension
  > {
    return createParallelBarsArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["dipStation", "parallelBars"];


  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PARALLEL_BARS_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = PARALLEL_BARS_BANDS;
}
