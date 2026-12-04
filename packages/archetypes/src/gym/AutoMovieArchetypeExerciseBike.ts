import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeExerciseBikeData } from "../internal/training-apparatus/AutoMovieArchetypeExerciseBikeData";

import { createExerciseBikeArchetype } from "../internal/training-apparatus/createExerciseBikeArchetype";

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
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The bike.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeExerciseBike.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeExerciseBike.Affordance,
    AutoMovieArchetypeExerciseBike.Dimension
  > {
    return createExerciseBikeArchetype(params, seed);
  }

  /**
   * The floor footprint, metres: the Peloton Bike's 120 x 60 cm (see the
   * source).
   */
  export const FOOTPRINT: Readonly<IFootprint> = {
    length: 1.2,
    width: 0.6,
  };

  /** The bottom bracket's height above the floor, metres: an estimate. */
  export const BRACKET: number = 0.3;

  /** The posts' radius, metres: an estimate. */
  export const TUBE: number = 0.025;

  /** The saddle behind the bracket, metres: an estimate. */
  export const SETBACK: number = 0.2;

  /** The handlebar ahead of the bracket, metres: an estimate. */
  export const REACH: number = 0.45;

  /** The saddle's length, metres: an estimate. */
  export const SADDLE: number = 0.26;

  /** The handlebar's diameter, metres: an estimate. */
  export const GRIP: number = 0.03;

  /** The pedals' stance, metres: an estimate. */
  export const STANCE: number = 0.16;

  /** Each pedal's plate, metres: as `AutoMovieArchetypeBicycle`'s. */
  export const PEDAL: Readonly<IPedal> = {
    width: 0.09,
    depth: 0.08,
  };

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
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    saddleHeight: "m",
    handlebarHeight: "m",
    handlebarWidth: "m",
    saddleWidth: "m",
    crank: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `exerciseBike` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    saddleHeight: AutoMovieArchetypeBand.metres(
      0.8,
      1.05,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    handlebarHeight: AutoMovieArchetypeBand.metres(
      0.95,
      1.2,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    handlebarWidth: AutoMovieArchetypeBand.metres(
      0.45,
      0.55,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    saddleWidth: AutoMovieArchetypeBand.metres(
      0.14,
      0.18,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    crank: AutoMovieArchetypeBand.metres(
      0.165,
      0.175,
      "the common 165 to 175 mm crank arms; the Peloton manual read gives no crank length",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      61,
      61,
      AutoMovieArchetypeExerciseBikeData.PELOTON,
    ),
  };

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
