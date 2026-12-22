import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { WALL_CLOCK_REFERENCE } from "../../../internal/wall-clock/WALL_CLOCK_REFERENCE";
import { WALL_CLOCK_UNITS } from "../../../internal/wall-clock/WALL_CLOCK_UNITS";
import { createWallClockArchetype } from "../../../internal/wall-clock/createWallClockArchetype";

/** Declares a wall clock with three geared hands. */
export namespace AutoMovieArchetypeWallClock {
  /**
   * Declare a round wall clock whose second hand drives the minute and the
   * hour hand.
   *
   * The origin is the axle where it meets the wall, `+Y` runs toward twelve
   * and `+Z` out of the dial. At rest all three hands point to twelve. A
   * positive turn runs clockwise as seen from the front.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWallClock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWallClock.Affordance,
    AutoMovieArchetypeWallClock.Dimension
  > {
    return createWallClockArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `secondHand`: the motor, turning without limit, 6 degrees a second.
   * - `minuteHand`: one sixtieth of `secondHand`.
   * - `hourHand`: one twelfth of `minuteHand`, a 720th of `secondHand`.
   * - `wall`: the back, which lies on the wall.
   */
  export type Affordance = "secondHand" | "minuteHand" | "hourHand" | "wall";

  /**
   * The measurements, metres except where stated:
   *
   * - `diameter`: the case across.
   * - `depth`: the case from the wall to its face.
   * - `rim`: the case's ring around the dial, seen from the front.
   * - `hourLength`: the hour hand from the axle to its tip.
   * - `minuteLength`: the minute hand from the axle to its tip.
   * - `secondLength`: the second hand from the axle to its tip.
   * - `handThickness`: a hand, and the step from one hand to the next.
   * - `mass`: the whole clock, kilograms.
   */
  export type Dimension =
    | "diameter"
    | "depth"
    | "rim"
    | "hourLength"
    | "minuteLength"
    | "secondLength"
    | "handThickness"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wallClock`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WALL_CLOCK_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    WALL_CLOCK_REFERENCE;
}
