import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { HURDLE_REFERENCE } from "../../../internal/track-apparatus/HURDLE_REFERENCE";
import { HURDLE_RULE_SOURCE } from "../../../internal/track-apparatus/HURDLE_RULE_SOURCE";
import { HURDLE_UNITS } from "../../../internal/track-apparatus/HURDLE_UNITS";
import { createHurdleArchetype } from "../../../internal/track-apparatus/createHurdleArchetype";
import { hurdleHeightBand as autoMovieArchetypeHurdleDataHeight } from "../../../internal/track-apparatus/hurdleHeightBand";

/** Constructs the hurdle archetype from its recipe. */
export namespace AutoMovieArchetypeHurdle {
  /**
   * The races, each fixing the top bar's height, and an author's own hurdle:
   *
   * - `men110`: the men's 110 m sprint hurdles, 1.067 m.
   * - `women100`: the women's 100 m sprint hurdles, 0.838 m.
   * - `men400`: the men's 400 m hurdles, 0.914 m.
   * - `women400`: the women's 400 m hurdles, 0.762 m.
   * - `specimen`: a hurdle outside the rule, such as a low one for training. Its
   *   `height` and `width` are then required too.
   */
  export type Kind = Race | "specimen";
  /** The races whose hurdle a rule measures. */
  export type Race = "men110" | "women100" | "men400" | "women400";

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
   * The parameters: the race, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    barDensity: number;
    mass: number;
    footLength: number;
    postThickness: number;
    barDepth: number;
    /** Which race. */
    kind: Kind;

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
   * @param params The race, or `specimen`, and any dimension the author fixes.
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
    return createHurdleArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "men110",
    "women100",
    "men400",
    "women400",
    "specimen",
  ];

  /** What each size is where its author says nothing. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    HURDLE_REFERENCE;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HURDLE_UNITS;

  /** The height band of each race. */
  export const HEIGHTS: Readonly<Record<Race, IAutoMovieModelBand>> = {
    men110: autoMovieArchetypeHurdleDataHeight(1.067, "men's 110 m"),
    women100: autoMovieArchetypeHurdleDataHeight(0.838, "women's 100 m"),
    men400: autoMovieArchetypeHurdleDataHeight(0.914, "men's 400 m"),
    women400: autoMovieArchetypeHurdleDataHeight(0.762, "women's 400 m"),
  };

  /** The bands every race shares. */
  export const SHARED: Readonly<
    Record<"width", IAutoMovieModelBand>
  > = {
    width: AutoMovieArchetypeBand.metres(
      1.18,
      1.2,
      `${HURDLE_RULE_SOURCE}: 1.18 to 1.20 m wide`,
    ),
  };

  /**
   * Each race's bands, its height with the shared width, the table
   * every producer draws from and the gallery lists.
   */
  export const BANDS: Readonly<
    Record<Race, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = {
    men110: { ...SHARED, height: HEIGHTS.men110 },
    women100: { ...SHARED, height: HEIGHTS.women100 },
    men400: { ...SHARED, height: HEIGHTS.men400 },
    women400: { ...SHARED, height: HEIGHTS.women400 },
  };
}
