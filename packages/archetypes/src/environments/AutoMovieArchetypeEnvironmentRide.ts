import type {
  IAutoMovieEnvironmentModule,
  IAutoMovieEnvironmentRide,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../models/core/AutoMovieArchetype";
import { declareEnvironmentRide } from "../internal/environment-declaration/declareEnvironmentRide";
import { coasterCarEnvironmentRideArchetype } from "../internal/ride-vehicles/coasterCarEnvironmentRideArchetype";

/** An amusement ride on a banked track: its car, rails and waiting platforms. */
export namespace AutoMovieArchetypeEnvironmentRide {
  /** The car's seat, facing +Z, and its level threshold on +X. */
  export type CarAffordance = "seat" | "boarding";

  /**
   * Make a coarse single-seat amusement ride car with a level side threshold.
   *
   * The origin is at track height. The car faces +Z, its threshold is on +X and
   * its seat faces +Z. The body is a visual proxy with no physics or restraint
   * metadata. A production can substitute another admitted rigid carriage while
   * leaving the path unchanged.
   *
   * @param id Model identity, defaulting to coaster-car.
   * @returns A generated model with seat and boarding affordances.
   */
  export function coasterCar(
    id: string | undefined = undefined,
  ): AutoMovieArchetype<CarAffordance, never, null> {
    return coasterCarEnvironmentRideArchetype(id);
  }

  /**
   * Declare a track, its car and its waiting platforms for the environment
   * compiler.
   *
   * The car stands at its rest distance as `carrier`, and its contacts are the
   * anchors `carrier/<affordance id>`. Each stop's anchor, `stops/<stop>`, is the
   * boarding threshold of a car held at the stop. The compiled environment's
   * `tracks` gives the path and the distances on it to the motion that carries
   * the car.
   *
   * @param input Path, rigid car with a named threshold and rider contact, rest
   *   distance and named stops.
   * @returns The definition that an environment item uses. The environment
   *   compiler reports invalid geometry.
   */
  export function trackedRide(
    input: IAutoMovieTrackedRide,
  ): IAutoMovieEnvironmentModule<IAutoMovieEnvironmentRide> {
    return () => declareEnvironmentRide(input);
  }
}
