import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { BICYCLE_STEM_RISE } from "../../../internal/vehicle-structures/BICYCLE_STEM_RISE";
import { BICYCLE_UNITS } from "../../../internal/vehicle-structures/BICYCLE_UNITS";
import { createBicycleArchetype } from "../../../internal/vehicle-structures/createBicycleArchetype";

/** The canonical producer and authoring contract. */
export namespace AutoMovieArchetypeBicycle {
  /**
   * A bicycle: two wheels, a frame, a saddle, handlebars, and a crank with its
   * two pedals.
   *
   * The bicycle stands upright with its bottom bracket over the origin and its
   * front toward `+Z`. The `crank` turns both arms: at travel 0 the left arm
   * (`+X`) points straight up, at top dead centre, and a positive travel pedals
   * forward. Each pedal rides the crank and stays level. The rider sits on the
   * `saddle`, whose height along the seat tube from the bottom bracket is the
   * `saddleHeight` dimension, and holds the two grips.
   *
   * The running gear reads both axles. The rigid fork has a measured caster
   * and no steering joint. Supply a gear list to replace the 34/17 drive.
   *
   * @param params Frame and rider contact dimensions.
   * @param seed Draw a stock stem when the author supplies no stem length.
   * @returns The bicycle declaration with its drive.
   */
  export function create(
    params: AutoMovieArchetypeBicycle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBicycle.Affordance,
    AutoMovieArchetypeBicycle.Dimension
  > {
    return createBicycleArchetype(params, seed);
  }

  /**
   * The stem's rise from the steering axis's perpendicular, degrees: the
   * common road stem's -6 degrees, so the stem climbs from the head of the fork
   * to the handlebar at `90 - headAngle + STEM_RISE` degrees above the
   * horizontal (BikeRadar, Bike stems explained,
   * https://www.bikeradar.com/advice/buyers-guides/bike-stems; Syncros RR 2.0
   * road stem, 70 to 130 mm at -6 degrees,
   * https://bike-components.de/en/Syncros/RR-2-0-31-8-Stem-p87132).
   */
  export const STEM_RISE: number = BICYCLE_STEM_RISE;

  /**
   * The affordance ids:
   *
   * - `saddle`: the seat, facing forward.
   * - `leftGrip`, `rightGrip`: the handlebar's grips on `+X` and `-X`, taken from
   *   above.
   * - `crank`: the crank's axle, out of the left side; its travel turns both
   *   arms, positive pedalling forward from the left arm's top dead centre.
   * - `leftSpindle`, `rightSpindle`: counter-rotate the pedal plates about the crank pins.
   * - `leftPedal`, `rightPedal`: the pedals, riding the crank and staying level.
   * - `frontSpin`, `rearSpin`: wheel travel about their axles, positive rolling
   *   forward.
   */
  export type Affordance =
    | "saddle"
    | "leftGrip"
    | "rightGrip"
    | "crank"
    | "frontSpin"
    | "rearSpin"
    | "leftPedal"
    | "rightPedal"
    | "leftSpindle"
    | "rightSpindle";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `wheelDiameter`: a wheel with its tyre.
   * - `headAngle`: the steering axis from the horizontal, degrees. With
   *   `forkOffset`, it sets the front axle, and so the wheelbase, from the
   *   head of the fork, as a frame's own geometry does.
   * - `forkOffset`: the front axle ahead of the steering axis, perpendicular
   *   to it.
   * - `bottomBracket`: the crank axle above the ground.
   * - `crank`: a crank arm's length, axle to pedal spindle.
   * - `stance`: the distance between the two crank arms' outer faces across the
   *   bicycle.
   * - `saddleHeight`: the saddle's top from the bottom bracket's centre along the
   *   seat tube.
   * - `seatAngle`: the seat tube from the horizontal, degrees.
   * - `saddleWidth`: the saddle's width.
   * - `reach`: the handlebar's middle ahead of the saddle's front, the fit's
   *   saddle-to-bar distance.
   * - `stem`: the stem's length, steering axis to handlebar clamp, rising at
   *   `STEM_RISE`.
   * - `handlebarWidth`: end to end.
   * - `gripDiameter`: the bar where the hands hold it.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "wheelDiameter"
    | "headAngle"
    | "forkOffset"
    | "bottomBracket"
    | "crank"
    | "stance"
    | "saddleHeight"
    | "seatAngle"
    | "saddleWidth"
    | "reach"
    | "stem"
    | "handlebarWidth"
    | "gripDiameter"
    | "chainstay"
    | "saddleLength"
    | "pedalWidth"
    | "pedalDepth"
    | "lean"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BICYCLE_UNITS;

  /** Authored geometry in metres, angles in degrees and mass in kilograms. */
  export interface IParams extends Record<Exclude<Dimension, "stem">, number> {
    readonly location: IAutoMovieCompilerLocation;
    readonly id?: string;
    /** Stem length in metres. Omit for the Syncros stock sizes. */
    readonly stem?: number;
    /** Chainring and sprocket tooth counts in shift order. */
    readonly gears?: readonly IAutoMovieVehicle.IGear[];
  }
}
