import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareHurdlePart } from "../../../internal/sport-parts/declareHurdlePart";
import { HURDLE_BANDS } from "../../../internal/track-apparatus/HURDLE_BANDS";
import { HURDLE_REFERENCE } from "../../../internal/track-apparatus/HURDLE_REFERENCE";
import { HURDLE_UNITS } from "../../../internal/track-apparatus/HURDLE_UNITS";
import { TRACK_DRESSES } from "../../../internal/track-apparatus/TRACK_DRESSES";
import { createHurdleArchetype } from "../../../internal/track-apparatus/createHurdleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** One hurdle of a hurdle race. */
export namespace AutoMovieArchetypeHurdle {
  /**
   * The races, each with a rule for its hurdle's height:
   *
   * - `men110`: the men's 110 m sprint hurdles, 1.067 m.
   * - `women100`: the women's 100 m sprint hurdles, 0.838 m.
   * - `men400`: the men's 400 m hurdles, 0.914 m.
   * - `women400`: the women's 400 m hurdles, 0.762 m.
   */
  export type Kind = "men110" | "women100" | "men400" | "women400";

  /**
   * The affordance ids:
   *
   * - `top`: the top bar's upper front edge along `+X`, `+Y` up, `+Z` toward the
   *   runner.
   * - `bar`: the top bar, taken from the runner's side.
   * - `leftWeight`, `rightWeight`: a counterweight's slide along its foot, toward
   *   the runner.
   */
  export type Affordance = "top" | "bar" | "leftWeight" | "rightWeight";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top bar's top above the track.
   * - `width`: across the lane, the uprights' outsides.
   * - `footLength`: each foot, from the uprights' far side toward the runner.
   * - `postThickness`: the feet, the uprights and the cross bar.
   * - `barHeight`, `barDepth`: the top bar's section; `barEdge`: how much of its
   *   two top edges is rounded off.
   * - `railHeight`: the middle of the cross bar above the track.
   * - `weight`: each counterweight, kilograms, part of the hurdle's mass.
   * - `weightLength`, `weightHeight`: a counterweight along the foot and up; it is
   *   as wide as the foot.
   * - `weightSetback`: a counterweight's middle before the top bar, toward the
   *   runner. Slid that way it takes more force to tilt the hurdle.
   * - `mass`: the whole hurdle, kilograms.
   */
  export type Dimension =
    | "height"
    | "width"
    | "footLength"
    | "postThickness"
    | "barHeight"
    | "barDepth"
    | "barEdge"
    | "railHeight"
    | "weight"
    | "weightLength"
    | "weightHeight"
    | "weightSetback"
    | "mass";

  /**
   * The parameters: the race, and any free dimension the author states.
   *
   * A hurdle without a race is its author's own, such as a low one for training. The
   * rule does not bound it, and its `height` and `width` are then required too.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "foot" | "upright" | "weight" | "bar",
      string
    >>>;
    /** Density relative to the unweighted parts of this model. */
    barDensity: number;
    mass: number;
    footLength: number;
    postThickness: number;
    barDepth: number;
    /** Which race; the author's own hurdle when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `hurdle` when absent. */
    id?: string;
  }

  /**
   * A track hurdle of a sprint or a 400 m hurdles race.
   *
   * It stands across the lane, its top bar along `X` centred over the origin
   * with its face toward `-Z`, where the runner comes from, and its two feet
   * reaching toward the runner along `-Z` from the uprights. A counterweight
   * slides on each foot and sets the force that tilts the hurdle; the rule asks
   * for the weight of 3.6 to 4 kg at the middle of the top bar's upper edge.
   * `top` is the top bar's upper
   * edge, the edge a hurdler's lead leg clears, along `+X` with `+Y` up and
   * `+Z` out of its face toward the runner; `bar` the top bar itself, a rod a
   * hand may take.
   *
   * Use `detail: "high"` for feet of rolled tube, capped uprights and the edges of the weights.
   *
   * @param params The race and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeHurdle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHurdle.Affordance,
    AutoMovieArchetypeHurdle.Dimension
  > {
    const { detail, ...hurdle } = params;
    return dressModel(
      createHurdleArchetype(hurdle, seed),
      detail,
      TRACK_DRESSES.hurdle,
    );
  }

  /** What each size is where its author says nothing. */
  export const REFERENCE = {
    ...HURDLE_REFERENCE,
    barDensity: 0.3,
    mass: 10,
    footLength: 0.6,
    postThickness: 0.03,
    barDepth: 0.02,
  } as const;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HURDLE_UNITS;

  /** The band of each dimension that a race's rule measures. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>>>
  > = HURDLE_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      men110: true,
      women100: true,
      men400: true,
      women400: true,
    }),
  } as const;

  /** A hurdle that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass" | "weight">, PartMeasure>>> {
    /** The race whose rule gives the sizes that are left out; `men110` when absent. */
    readonly kind?: Kind;

    /** The whole hurdle, kilograms; 10 when absent, the least that the rule allows. */
    readonly massKg?: PartMeasure;

    /** Each counterweight, kilograms. */
    readonly weightKg?: PartMeasure;

    /** The top bar, kilograms; 0.35 when absent, an estimate. */
    readonly barKg?: PartMeasure;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<"foot" | "upright" | "weight" | "bar", string>>>;
  }

  /**
   * Declare a hurdle as one part that stands across the lane over `base`, its feet toward the
   * runner at `-Z`.
   *
   * The site `top` is the upper edge on the runner's side and `bar` the top bar as a hand takes
   * it. The controls `leftWeight` and `rightWeight` slide the counterweight at `+X` and at `-X`
   * toward the runner, metres from where an official sets it for the race.
   *
   * @param params The race and any size in place of its rule's or of {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHurdlePart(params);
  }
}
