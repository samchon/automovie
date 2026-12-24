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
 * out of the car. The car moves only by a motion, along the published connector
 * `travel`. Its states are `<stop>` with the car's doors closed and
 * `<stop>/open` with them open. Anchors:
 *
 * - `<stop>`: the car's sill at that stop.
 * - `<stop>/approach`: the far edge of the landing, or the outer face of the wall
 *   without one, facing like the sill.
 * - `<stop>/call`: what a finger presses on the call plate.
 * - `cab/<id>`: the car's joints and sites where the car and its doors rest.
 *
 * Its parts are `walls`, `cab`, `cab/<joint>` and, at every stop,
 * `stops/<stop>/landing`, `stops/<stop>/doors`, `stops/<stop>/doors/<joint>` and
 * `stops/<stop>/call`. The space of a stop is `stops/<stop>` and its doorway
 * `stops/<stop>/opening`.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentLift {
  /** Discriminator. */
  type: "lift";

  /** The car. */
  car: IAutoMovieEnvironmentLiftCar;

  /**
   * The doors of every landing, in the front wall. Their aperture is what a body
   * passes, and they state no `values`, because `rest` opens them. They may reach
   * behind the wall into the shaft, as leaves that slide there do.
   */
  doors: IAutoMovieEnvironmentOpeningFillModel;

  /**
   * Thickness of every wall of the shaft, or of the building's wall that holds
   * the doors, metres.
   *
   * @exclusiveMinimum 0
   */
  wall: number;

  /**
   * Distance from the car's sill to the landing's edge, metres. The front wall
   * begins there, or behind the part of the doors that reaches into the shaft.
   * The car with its doors open reaches no farther.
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
   * The stops, in any order. Two lie farther apart than the hole of the landing
   * doors is high, by at least the thickness of the landing above it.
   *
   * @minItems 2
   */
  stops: readonly IAutoMovieEnvironmentLiftStop[];

  /** Where the car stands before any motion. */
  rest: IAutoMovieEnvironmentLiftRest;
}
