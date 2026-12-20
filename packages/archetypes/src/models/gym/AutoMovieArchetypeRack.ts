import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { RACK_BANDS } from "../../internal/load-models/RACK_BANDS";
import { RACK_KINDS } from "../../internal/load-models/RACK_KINDS";
import { RACK_UNITS } from "../../internal/load-models/RACK_UNITS";
import { createRack } from "../../internal/load-models/createRack";

/** Public operations for Auto Movie Archetype Rack. */
export namespace AutoMovieArchetypeRack {
  /**
   * A squat rack: two uprights, each with a hook a barbell rests on.
   *
   * It stands on the floor with the middle of its footprint at the origin, the
   * uprights on either side of `X`, the hooks reaching toward `-Z`, where the
   * lifter stands. `rest` is the place between the two hooks where the bar's
   * middle lies, on the bar's axis, with `+Y` up.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Selects any free catalogue dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRack.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRack.Affordance,
    AutoMovieArchetypeRack.Dimension
  > {
    return createRack(params, seed);
  }

  /** The kinds of rack: `squat`, a squat rack of two uprights with bar hooks. */
  export type Kind = "squat";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = RACK_KINDS;


  /**
   * The affordance ids: `rest`, where a bar laid on both hooks has its middle,
   * on the bar's axis, `+Y` up.
   */
  export type Affordance = "rest";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the uprights'.
   * - `width`: between the uprights' middles.
   * - `pin`, `pitch`: adjustment index and distance between pin holes.
   * - `rest`: a resting bar's axis above the floor.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "width" | "rest" | "mass" | "post" | "hook" | "lip" | "barDiameter" | "pin" | "pitch";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RACK_UNITS;

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    height: number;
    width: number;
    mass: number;
    /** Upright width, hook reach and hook plate thickness in metres. */
    post: number;
    hook: number;
    lip: number;
    /** Diameter of the supported shaft, metres. */
    barDiameter: number;
    /** Pin index from the lowest bar position. */
    pin?: number;
    /** Which rack; `squat` when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `rack` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = RACK_BANDS;
}
