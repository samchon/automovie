import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { EXERCISE_BIKE_BANDS } from "../../internal/training-apparatus/EXERCISE_BIKE_BANDS";
import { EXERCISE_BIKE_FOOTPRINT } from "../../internal/training-apparatus/EXERCISE_BIKE_FOOTPRINT";
import { EXERCISE_BIKE_UNITS } from "../../internal/training-apparatus/EXERCISE_BIKE_UNITS";
import { createExerciseBikeArchetype } from "../../internal/training-apparatus/createExerciseBikeArchetype";

/** Constructs the exercise bike archetype from its recipe. */
export namespace AutoMovieArchetypeExerciseBike {
  /**
   * A stationary exercise bike (an indoor cycle): a frame on a floor base with
   * a saddle, a handlebar, a crank and two pedals.
   *
   * It stands with its bottom bracket over the origin and its front toward
   * `+Z`, the rider facing `+Z`. The `crank` turns both arms, the left one
   * (`+X`) straight up at rest and a positive travel pedalling forward; each
   * pedal rides it and stays level. The rider sits astride the `saddle`, behind
   * and above the bracket, and holds `leftGrip` and `rightGrip` at the
   * handlebar's ends.
   *
   * @param params Measured machine and contact dimensions.
   * @param seed Selects any free catalogue dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeExerciseBike.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeExerciseBike.Affordance,
    AutoMovieArchetypeExerciseBike.Dimension
  > {
    return createExerciseBikeArchetype(params, seed);
  }

  /**
   * The floor footprint, metres: the 120 x 60 cm of the Peloton Bike user
   * manual's specifications.
   */
  export const FOOTPRINT: Readonly<IFootprint> = EXERCISE_BIKE_FOOTPRINT;

  /**
   * The affordance ids:
   *
   * - `saddle`: the saddle, sat astride, `+Z` the way the rider faces.
   * - `leftGrip`, `rightGrip`: the handlebar's ends, taken from above.
   * - `crank`: the crank's axle, out of the left side.
   * - `leftPedal`, `rightPedal`: the pedals, riding the crank.
   */
  export type Affordance =
    | "saddle"
    | "leftGrip"
    | "rightGrip"
    | "crank"
    | "leftPedal"
    | "rightPedal";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `saddleHeight`: the saddle's top above the floor.
   * - `handlebarHeight`: the handlebar's axis above the floor.
   * - `handlebarWidth`: end to end.
   * - `saddleWidth`: the saddle's.
   * - `crank`: the arm's length.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "saddleHeight"
    | "handlebarHeight"
    | "handlebarWidth"
    | "saddleWidth"
    | "crank"
    | "bracket"
    | "reach"
    | "setback"
    | "stance"
    | "grip"
    | "hand"
    | "pedalWidth"
    | "pedalDepth"
    | "pedalThickness"
    | "saddleDepth"
    | "saddleThickness"
    | "baseHeight"
    | "tube"
    | "crankRadius"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = EXERCISE_BIKE_UNITS;

  /** Measured machine and contact dimensions. */
  export interface IParams extends Record<Exclude<Dimension, "mass">, number> {
    location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `exerciseBike` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = EXERCISE_BIKE_BANDS;

  /** The bike's floor footprint, the shape of `FOOTPRINT`. */
  export interface IFootprint {
    /** Floor length along the bike, metres. */
    length: number;

    /** Floor width across the bike, metres. */
    width: number;
  }

  /** A pedal plate's size, the shape of `PEDAL`. */
  export interface IPedal {
    /** The pedal plate's width, metres. */
    width: number;

    /** The pedal plate's depth, metres. */
    depth: number;
  }
}
