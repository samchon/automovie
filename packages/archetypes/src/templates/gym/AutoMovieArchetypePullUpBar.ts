import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/gym/animal-parts/PartMeasure";

import { declarePullUpBarPart } from "../../internal/templates/gym/gym-parts/declarePullUpBarPart";
import { PULL_UP_BAR_BANDS } from "../../internal/templates/gym/training-apparatus/PULL_UP_BAR_BANDS";
import { PULL_UP_BAR_UNITS } from "../../internal/templates/gym/training-apparatus/PULL_UP_BAR_UNITS";
import { TRAINING_COLORS } from "../../internal/templates/gym/training-apparatus/TRAINING_COLORS";

/** A bar on two posts to hang or swing from: a pull-up bar or a horizontal bar. */
export namespace AutoMovieArchetypePullUpBar {
  /**
   * The kinds of bar:
   *
   * - `gym`: a pull-up bar, of its author's own sizes.
   * - `horizontalBar`: gymnastics' horizontal bar.
   */
  export type Kind = "gym" | "horizontalBar";

  /**
   * The affordance ids: `bar`, the bar's middle on its axis, `+Y` up, hung from
   * below.
   */
  export type Affordance = "bar";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bar's axis above the floor.
   * - `length`: the bar's, between its uprights.
   * - `diameter`: the bar's thickness.
   * - `mass`: kilograms.
   * - `upright`: a post's radius.
   * - `top`: the horizontal bar's upper edge above the floor, as the norm measures.
   * - `plate`, `plateThickness`: the side and the thickness of a floor plate.
   * - `guySpan`, `guyDepth`: between the floor anchors along the bar and across it.
   * - `guyDiameter`: a cable's thickness.
   * - `sag`: how far the bar's middle goes down at most.
   */
  export type Dimension =
    | "height" | "length" | "diameter" | "mass" | "upright"
    | "top" | "plate" | "plateThickness"
    | "guySpan" | "guyDepth" | "guyDiameter" | "sag";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = PULL_UP_BAR_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `bar`: what the hands take.
   * - `frame`: the uprights and their plates.
   * - `guys`: the wires.
   */
  export type Colored = "bar" | "frame" | "guys";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.pullUpBar;

  /**
   * The parameters: the kind and its dimensions.
   *
   * A bar without a kind is a pull-up bar.
   *
   * The norm's measure holds for each size of a horizontal bar left out. Its
   * height is stated by the bar's axis or by its upper edge.
   */
  export type IParams = Partial<Record<Dimension, number>> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    id?: string;
    /** Radius of either post in metres. */
    upright: number;
    mass: number;
  } & (
    | { kind?: "gym"; height: number; length: number; diameter: number }
    | { kind: "horizontalBar"; height?: undefined }
    | { kind: "horizontalBar"; height: number; top?: undefined }
  );

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = PULL_UP_BAR_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: ["gym", "horizontalBar"] as readonly Kind[],
  } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    gym: {
      height: 2.2,
      length: 1.15,
      diameter: 0.031,
      upright: 0.03,
      mass: 27.5,
    },
    horizontalBar: { upright: 0.04, mass: 60 },
  } as const;

  /**
   * A bar that is one part, each size as {@link Dimension} describes it.
   *
   * The `height` of the axis counts before the upper edge at `top`. A gym bar stands free
   * unless a guy size is given. A horizontal bar always has four guys. Missing guy sizes
   * use the horizontal bar norm of 5.5 m span, 4 m depth and 10 mm diameter.
   * A bar with a `sag` gives.
   */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Which bar; `gym` when absent. */
    readonly kind?: Kind;

    /** The whole apparatus, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of all of it; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a bar to hang from as one part that stands on the floor at `base`, the bar along
   * `X`.
   *
   * The control `barSag` of one that gives says how many metres the site `bar` lies under its
   * place at rest.
   *
   * @param params The kind and any size in place of the middle of its norm or of
   *   {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePullUpBarPart(params);
  }
}
