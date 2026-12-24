import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { PARALLEL_BARS_BANDS } from "../../internal/suspended-apparatus/PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_UNITS } from "../../internal/suspended-apparatus/PARALLEL_BARS_UNITS";
import { createParallelBarsArchetype } from "../../internal/suspended-apparatus/createParallelBarsArchetype";

/** The parallel bars of men's gymnastics, or a gym's dip station. */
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
   * - `posts`, `upright`: between a bar's two posts, and a post's radius.
   * - `girder`: the side of the base's square girders.
   * - `foot`: how far a dip station's feet reach outward from their girder.
   * - `sag`: how far the middle of a rail goes down at most.
   */
  export type Dimension =
    | "height" | "length" | "spacing" | "diameter" | "mass"
    | "rise" | "posts" | "upright" | "top" | "girder" | "foot" | "sag";

  /**
   * The parameters: the kind and its dimensions. The norm's measure holds for each
   * size of gymnastics' bars left out.
   */
  export type IParams = {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    mass: number;
    /** Centre distance of the two rails and radius of each post in metres. */
    spacing: number;
    upright: number;
    /** Side of the base's girders in metres; a share of the posts when absent. */
    girder?: number;
  } & (
    | ({
        kind: "parallelBars";
        /** Upper edge, length, lateral and vertical section, post distance and sag in metres. */
      } & Partial<Record<"top" | "length" | "diameter" | "rise" | "posts" | "sag", number>>)
    | {
        kind: "dipStation";
        /** Round rail diameter, axis height, length and post centre distance in metres. */
        diameter: number;
        height: number;
        length: number;
        posts: number;
        /** Reach of each foot outward in metres; a share of the posts when absent. */
        foot?: number;
        /** Greatest sag of a rail's middle in metres; stiff when absent. */
        sag?: number;
      }
  );

  /**
   * Two level bars side by side to bear on with the hands: gymnastics' parallel
   * bars or a gym's dip station.
   *
   * They stand on the floor with the middle of their footprint at the origin,
   * the bars along `Z`, one on each side of `X`. `barLeft` (on `+X`) and
   * `barRight` are the bars' middles, on their axes, with `+Y` up. The posts of
   * each bar stand on a girder. Crossbars join the girders of gymnastics' bars at
   * both ends; a dip station's have feet outward instead.
   *
   * The rails of gymnastics' bars give under a gymnast, and a dip station's too when
   * their `sag` is stated. The channels `barLeftSag` and `barRightSag` say how many
   * metres the middle of each then lies below its place at rest. The staging sets them.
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    dipStation: true,
    parallelBars: true,
  });

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PARALLEL_BARS_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = PARALLEL_BARS_BANDS;
}
