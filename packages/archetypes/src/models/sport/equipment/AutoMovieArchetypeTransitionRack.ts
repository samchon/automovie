import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { TRANSITION_RACK_REFERENCE } from "../../../internal/sport-implements/TRANSITION_RACK_REFERENCE";
import { TRANSITION_RACK_UNITS } from "../../../internal/sport-implements/TRANSITION_RACK_UNITS";
import { createTransitionRackArchetype } from "../../../internal/sport-implements/createTransitionRackArchetype";
import { declareTransitionRackPart } from "../../../internal/sport-parts/declareTransitionRackPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The rack of a triathlon's transition area, where bicycles hang by the saddle. */
export namespace AutoMovieArchetypeTransitionRack {
  /**
   * One bay of a triathlon transition rack: a horizontal bar on two A-frame
   * ends. Its origin is on the ground at the middle of the bay, the bar runs
   * along X and the bicycles stand along +Z and -Z of it. A bicycle racks by
   * its saddle nose on the bar's top (`bar`), the arrangement World Triathlon
   * allows where the race racks by the saddle. The bar's height is set so that
   * the saddle rests on it with both wheels on the ground.
   *
   * Use `detail: "high"` for a rolled bead and a plug at either end of the bar.
   *
   * @param params The bay's authored sizes and mass.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTransitionRack.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTransitionRack.Affordance,
    AutoMovieArchetypeTransitionRack.Dimension
  > {
    const { detail, ...rack } = params;
    return dressModel(
      createTransitionRackArchetype(rack, seed),
      detail,
      SPORT_DRESSES.transitionRack,
    );
  }

  /**
   * The affordance id `bar`: the bar's top, `height` above the ground at the
   * bay's middle, where a racked bicycle's saddle nose rests. Its frame is
   * unrotated, `+Y` up, and the surface runs the bay's `length` along `X` and
   * the bar's diameter along `Z`.
   */
  export type Affordance = "bar";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`: the bay's.
   * - `height`: the bar's top above the ground.
   * - `barDiameter`: the bar's outside.
   * - `legDiameter`: a leg's outside; the bar's when absent.
   * - `spread`: how far fore and aft of the bar each leg's line meets the ground.
   * - `mass`: the whole frame's, kilograms.
   */
  export type Dimension =
    | "length"
    | "height"
    | "barDiameter"
    | "legDiameter"
    | "spread"
    | "mass";
  /**
   * The parts that have a color of their own:
   *
   * - `frame`: all of it.
   */
  export type Colored = "frame";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.transitionRack;

  /** The parameters: the bay as its author measured it; none is drawn. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    length: number;
    height: number;
    barDiameter: number;
    mass: number;

    /** The model's id, unique in a scene; `transitionRack` when absent. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TRANSITION_RACK_UNITS;
  /** What a dimension is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...TRANSITION_RACK_REFERENCE,
    mass: 15,
    length: 1.5,
    height: 0.8,
    barDiameter: 0.05,
  };

  /** A triathlon transition rack bay as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a triathlon transition rack bay as one part exposing `bar`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTransitionRackPart(params);
  }
}
