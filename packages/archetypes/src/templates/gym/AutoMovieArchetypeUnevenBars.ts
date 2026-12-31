import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMoviePartAssembly } from "@automovie/interface";
import type { PartMeasure } from "../../internal/templates/gym-apparatus/animal-parts/PartMeasure";
import { declareUnevenBarsPart } from "../../internal/templates/gym-apparatus/gym-parts/declareUnevenBarsPart";
import { SUSPENDED_COLORS } from "../../internal/templates/gym-apparatus/suspended-apparatus/SUSPENDED_COLORS";
import { UNEVEN_BARS_BANDS } from "../../internal/templates/gym-apparatus/suspended-apparatus/UNEVEN_BARS_BANDS";
import { UNEVEN_BARS_UNITS } from "../../internal/templates/gym-apparatus/suspended-apparatus/UNEVEN_BARS_UNITS";

/** The uneven bars of women's gymnastics: a low and a high rail on guyed posts. */
export namespace AutoMovieArchetypeUnevenBars {

  /* The competition uneven bars dimensions and named grips. */
  /**
   * The affordance ids:
   *
   * - `lowBar`: the low rail, on `-Z`, its top at `lowHeight`.
   * - `highBar`: the high rail, on `+Z`, its top at `highHeight`.
   *
   * Each is a bar the hands grip anywhere along its whole `length`, the rail's
   * diameter (`diameter`) across the grip, and any turn about it is the same
   * grasp. Each frame is unrotated at the rail's middle on its axis, so `+X`
   * runs along the rail and `+Y` up.
   */
  export type Affordance = "lowBar" | "highBar";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`, `diameter`: a rail's.
   * - `lowHeight`, `highHeight`: the rails' upper edges above the floor.
   * - `diagonal`: the inner distance between the rails.
   * - `mass`: kilograms.
   * - `between`: between the two posts of a rail.
   * - `post`: a post's diameter.
   * - `foot`, `footWidth`: a foot's thickness and its width.
   * - `overhang`: how far a foot reaches beyond each rail.
   * - `guySpan`, `guyDepth`: between the floor anchors along the rails and across.
   * - `guyDiameter`: a cable's thickness.
   * - `sag`: how far the middle of a rail goes down at most.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "lowHeight"
    | "highHeight"
    | "diagonal"
    | "mass"
    | "between" | "post" | "foot" | "footWidth" | "overhang"
    | "guySpan" | "guyDepth" | "guyDiameter" | "sag";

  /**
   * The parts that have a color of their own:
   *
   * - `bars`, `posts`, `feet`: each its own.
   * - `guys`: the wires.
   */
  export type Colored = "feet" | "bars" | "posts" | "guys";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SUSPENDED_COLORS.unevenBars;

  /** Fixed dimension overrides and the scene model id. */
  export interface IParams
    extends Partial<Record<Dimension, number>> {
    readonly detail?: "low" | "high";
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Metres for geometry and kilograms for model mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = UNEVEN_BARS_UNITS;

  /** The standard-height competition setup. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    UNEVEN_BARS_BANDS;

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 110 } as const;

  /** Uneven bars that are one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass" | "sag">, PartMeasure>>> {
    /** How far the middle of a rail goes down at most, metres; `false` for rigid rails. */
    readonly sag?: PartMeasure | false;

    /** The whole apparatus, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of the rails; `composite` when absent. The rest is steel. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare uneven bars as one part that stands on the floor, `base` midway between the rails,
   * which run along `X`, and the high one at `+Z`.
   *
   * The controls `lowBarSag` and `highBarSag` say how many metres the middle of each rail lies
   * under its place at rest, and the sites `lowBar` and `highBar` go along.
   *
   * @param params Any size in place of the middle of its norm, and the weight; that of
   *   {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareUnevenBarsPart(params);
  }
}
