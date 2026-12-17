import type { IAutoMovieEnvironmentLiftCall } from "./IAutoMovieEnvironmentLiftCall";
import type { IAutoMovieEnvironmentLiftCar } from "./IAutoMovieEnvironmentLiftCar";
import type { IAutoMovieEnvironmentLiftLanding } from "./IAutoMovieEnvironmentLiftLanding";
import type { IAutoMovieEnvironmentLiftRest } from "./IAutoMovieEnvironmentLiftRest";
import type { IAutoMovieEnvironmentLiftShaft } from "./IAutoMovieEnvironmentLiftShaft";
import type { IAutoMovieEnvironmentLiftStop } from "./IAutoMovieEnvironmentLiftStop";
import type { IAutoMovieEnvironmentOpeningFillModel } from "./IAutoMovieEnvironmentOpeningFillModel";

/**
 * A lift: one car that stops at several floors of one upright shaft.
 *
 * The frame is the middle of the car's sill at height 0, with `+Y` up and `+Z`
 * out of the car. The car moves only by a motion, along the published travel and
 * between the published stops. Anchors:
 *
 * - `<stop>`: the car's sill at that stop.
 * - `<stop>/approach`: the far edge of the landing, facing like the sill.
 * - `<stop>/call`: the call plate's joint or site.
 * - `car/<id>`: the car's joints and sites where the car rests.
 */
export interface IAutoMovieEnvironmentLift {
  /** Discriminator. */
  type: "lift";

  /** The car. */
  car: IAutoMovieEnvironmentLiftCar;

  /**
   * The doors of every landing, in the shaft's front wall. Their clear width and
   * height are the hole that a body passes.
   */
  doors: IAutoMovieEnvironmentOpeningFillModel;

  /**
   * Distance between the car's sill and the landing, metres.
   *
   * @exclusiveMinimum 0
   */
  gap: number;

  /** The walls around the car. Absent, a building's walls are its shaft. */
  shaft?: IAutoMovieEnvironmentLiftShaft;

  /** The floor before every door. Absent, the stops lie on a building's floors. */
  landing?: IAutoMovieEnvironmentLiftLanding;

  /** The call plate beside every door; none when absent. */
  call?: IAutoMovieEnvironmentLiftCall;

  /**
   * The stops. No two lie closer than the hole of the landing doors is high.
   *
   * @minItems 2
   */
  stops: readonly IAutoMovieEnvironmentLiftStop[];

  /** Where the car stands before any motion. */
  rest: IAutoMovieEnvironmentLiftRest;
}
