import type { IAutoMovieVehicle, IAutoMovieVehicleTwoWheel } from "@automovie/interface";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { BICYCLE_DATA_GEOMETRY } from "../internal/road-vehicle-geometry/BICYCLE_DATA_GEOMETRY";

import { createBicycleArchetype } from "../internal/vehicle-structures/createBicycleArchetype";
import { vehicleBicycleArchetype } from "../internal/vehicle-structures/vehicleBicycleArchetype";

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
   * `AutoMovieArchetypeBicycle.vehicle` gives its running gear, which a vehicle
   * law (`AutoMovieMotionVehicle.drive`) rides along a trajectory.
   *
   * @param seed Draws within each free dimension's band. Omit for midpoints.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeBicycle.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBicycle.Affordance,
    AutoMovieArchetypeBicycle.Dimension
  > {
    return createBicycleArchetype(params, seed);
  }

  /**
   * The rear axle from the bottom bracket, metres: a typical road chain stay,
   * not read at a source.
   */
  export const CHAINSTAY: number = 0.42;

  /**
   * The head of the fork below and behind the handlebar's middle, metres: the
   * drawn stem's drop and setback, typical, not read at a source.
   */
  export const HEAD: Readonly<{ drop: number; back: number }> = {
    drop: 0.08,
    back: 0.06,
  };

  /** A saddle's length, metres: typical, not read at a source. */
  export const SADDLE: number = 0.27;

  /** A pedal's platform, metres: typical, not read at a source. */
  export const PEDAL: Readonly<IPedal> = {
    width: 0.09,
    depth: 0.08,
  };

  /**
   * The affordance ids:
   *
   * - `saddle`: the seat, facing forward.
   * - `leftGrip`, `rightGrip`: the handlebar's grips on `+X` and `-X`, taken from
   *   above.
   * - `crank`: the crank's axle, out of the left side; its travel turns both
   *   arms, positive pedalling forward from the left arm's top dead centre.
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
    | "rightPedal";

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
   * - `reach`: the handlebar ahead of the saddle's middle.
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
    | "handlebarWidth"
    | "gripDiameter"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    wheelDiameter: "m",
    headAngle: "degrees",
    forkOffset: "m",
    bottomBracket: "m",
    crank: "m",
    stance: "m",
    saddleHeight: "m",
    seatAngle: "degrees",
    saddleWidth: "m",
    reach: "m",
    handlebarWidth: "m",
    gripDiameter: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `bicycle` when absent. */
    id?: string;
  }

  /**
   * The band of each free dimension; every one is provisional, read at
   * secondary sources or not at all.
   */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    wheelDiameter: AutoMovieArchetypeBand.metres(
      0.672,
      0.702,
      "ISO 5775 622 mm bead seat plus twice a 25 to 40 mm tyre (Wikipedia, ISO 5775, https://en.wikipedia.org/wiki/ISO_5775)",
      true,
    ),
    headAngle: AutoMovieArchetypeBand.of(
      "degrees",
      71,
      74,
      "road bicycle head tube angles of about 71 to 74 degrees (Wikipedia, Bicycle and motorcycle geometry, https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_geometry; road.cc, Bike geometry 101, https://road.cc/content/feature/bike-geometry-101-learn-why-frame-angles-trail-matter-267512)",
      true,
    ),
    forkOffset: AutoMovieArchetypeBand.metres(
      0.04,
      0.055,
      "road fork offsets (rake) of 40 to 55 mm (Wikipedia, Bicycle and motorcycle geometry, https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_geometry; road.cc, How to read a bike geometry table, https://road.cc/content/feature/how-read-bike-geometry-table-268675)",
      true,
    ),
    bottomBracket: AutoMovieArchetypeBand.metres(
      0.26,
      0.29,
      BICYCLE_DATA_GEOMETRY,
      true,
    ),
    crank: AutoMovieArchetypeBand.metres(
      0.165,
      0.18,
      "crank lengths of 165 to 180 mm (Wikipedia, Crankset, https://en.wikipedia.org/wiki/Crankset)",
      true,
    ),
    stance: AutoMovieArchetypeBand.metres(
      0.15,
      0.17,
      "pedal stance width; no value was found at a source",
      true,
    ),
    saddleHeight: AutoMovieArchetypeBand.metres(
      0.62,
      0.8,
      "0.883 of an inseam of about 0.70 to 0.90 m, LeMond's rule as given by Bini, Hume and Croft 2011, Sports Med 41:463 (https://paulogentil.com/pdf/Effects%20of%20Bicycle%20Saddle%20Height%20on%20Knee%20Injury%20Risk%20and%20Cycling%20Performance.pdf); the inseam range is an estimate",
      true,
    ),
    seatAngle: AutoMovieArchetypeBand.of(
      "degrees",
      72,
      74,
      BICYCLE_DATA_GEOMETRY,
      true,
    ),
    saddleWidth: AutoMovieArchetypeBand.metres(
      0.13,
      0.16,
      "saddle width, not read at a source",
      true,
    ),
    reach: AutoMovieArchetypeBand.metres(
      0.48,
      0.56,
      BICYCLE_DATA_GEOMETRY,
      true,
    ),
    handlebarWidth: AutoMovieArchetypeBand.metres(
      0.34,
      0.5,
      "drop handlebar widths of 34 to 50 cm (Wikipedia, Bicycle handlebar, https://en.wikipedia.org/wiki/Bicycle_handlebar)",
      true,
    ),
    gripDiameter: AutoMovieArchetypeBand.metres(
      0.0222,
      0.0238,
      "22.2 mm flat bar and 23.8 mm drop bar grip areas (Wikipedia, Bicycle handlebar, https://en.wikipedia.org/wiki/Bicycle_handlebar)",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      14,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
  /**
   * The greatest lean, degrees: provisional. No figure for a bicycle was read
   * at a source; the road motorcycle's limit of
   * `AutoMovieArchetypeMotorcycle.LEAN` is taken as the bound a narrower tyre
   * does not exceed.
   */
  export const LEAN: number = 50;

  /**
   * The bicycle's running gear as a vehicle law reads it
   * (`AutoMovieMotionVehicle.drive` over the bicycle's entity): a single-track
   * vehicle leaning into its turns up to `LEAN`, its root at the bottom bracket
   * ahead of the rear tyre's contact by the chain stay's run, both wheels
   * rolling on their spins, and the crank driving the rear wheel through the
   * gear. The fork is drawn, not articulated, so its caster is the drawn fork's
   * rake from vertical and steers nothing.
   *
   * @param bicycle The bicycle.
   * @param gears The gears the rider shifts through; the compact road
   *   chainset's 34 teeth on the cassette's 17 when absent, a ratio of 2
   *   (Wikipedia, Bicycle gearing,
   *   https://en.wikipedia.org/wiki/Bicycle_gearing).
   * @returns The bicycle's vehicle sheet.
   */
  export function vehicle(
    bicycle: AutoMovieArchetype<Affordance, Dimension>,
    gears: IAutoMovieVehicle.IGear[] | undefined = undefined,
  ): IAutoMovieVehicleTwoWheel<Affordance> {
    return vehicleBicycleArchetype(bicycle, gears);
  }

  /** A pedal platform's size, the shape of `PEDAL`. */
  export interface IPedal {
    /** The pedal platform's width, metres. */
    width: number;

    /** The pedal platform's depth, metres. */
    depth: number;
  }
}
