import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/gym/animal-parts/PartMeasure";
import { kindsOf } from "../../internal/templates/gym/authored-measures/kindsOf";

import { declareParallelBarsPart } from "../../internal/templates/gym/gym-parts/declareParallelBarsPart";
import { PARALLEL_BARS_BANDS } from "../../internal/templates/gym/suspended-apparatus/PARALLEL_BARS_BANDS";
import { PARALLEL_BARS_UNITS } from "../../internal/templates/gym/suspended-apparatus/PARALLEL_BARS_UNITS";
import { SUSPENDED_COLORS } from "../../internal/templates/gym/suspended-apparatus/SUSPENDED_COLORS";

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
   * - `leftGrip`: the bar on `+X`, its middle on its axis, `+Y` up.
   * - `rightGrip`: the bar on `-X`.
   */
  export type Affordance = "leftGrip" | "rightGrip";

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
   * - `foot`: how far the feet reach outward from their girder.
   * - `sag`: how far the middle of a rail goes down at most.
   */
  export type Dimension =
    | "height" | "length" | "spacing" | "diameter" | "mass"
    | "rise" | "posts" | "upright" | "top" | "girder" | "foot" | "sag";

  /**
   * The parts that have a color of their own:
   *
   * - `bars`: what the hands take.
   * - `frame`: what they stand on.
   */
  export type Colored = "bars" | "frame";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SUSPENDED_COLORS.parallelBars;

  /**
   * The parameters: the kind and its dimensions. The norm's measure holds for each
   * size of gymnastics' bars left out. Other bars state their `length`,
   * `diameter`, `posts` and either `height` or `top`.
   *
   * With `rise` the rails are oval, and round without. With `foot` each girder has
   * feet outward and leaves the way in open; without it crossbars tie the girders,
   * but for a dip station, whose feet are then a share of its posts. With `sag` the
   * rails give.
   */
  export type IParams = {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    id?: string;
    mass: number;
    /** Centre distance of the two rails and radius of each post in metres. */
    spacing: number;
    upright: number;
    /** The kind whose form and norm the bars have; the author's own when absent. */
    kind?: Kind;
    /** What the rails sound of when struck; the kind's, or metal, when absent. */
    rail?: "metal" | "wood";
  } & Partial<Record<Exclude<Dimension, "mass" | "spacing" | "upright">, number>>;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PARALLEL_BARS_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = PARALLEL_BARS_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      dipStation: true,
      parallelBars: true,
    }),
  } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    parallelBars: { spacing: 0.5, upright: 0.025, mass: 150 },
    dipStation: {
      spacing: 0.55,
      upright: 0.025,
      mass: 30,
      height: 1.3,
      diameter: 0.04,
      length: 0.6,
      posts: 0.4,
    },
  } as const;

  /**
   * Bars that are one part, each size as {@link Dimension} describes it.
   *
   * With a `rise` the rails are oval, and round without. The `height` of their axes counts
   * before the upper edge at `top`. With a `foot` each upright has a foot outward and the way in
   * is open; without one crossbars join the girders. A dip station has feet when none is stated.
   */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Which bars; `dipStation` when absent. */
    readonly kind?: Kind;

    /** The whole apparatus, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of the rails; `steel` for a dip station and `wood` for parallel bars when absent. */
    readonly material?: string;

    /** What the rails sound of when struck; the kind's (`wood` or `metal`) when absent. */
    readonly rail?: "metal" | "wood";

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare two level bars as one part that stands on the floor over `base`, the bars along `Z`
   * and the sites `leftGrip` at `+X` and `rightGrip` at `-X` on their axes.
   *
   * The controls `barLeftSag` and `barRightSag` of bars that give say how many metres the
   * middle of each lies under its place at rest, and its site goes along.
   *
   * @param params The kind and any size in place of the middle of its norm or of
   *   {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareParallelBarsPart(params);
  }
}
