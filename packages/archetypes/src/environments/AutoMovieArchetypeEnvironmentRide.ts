import type {
  IAutoMovieEnvironmentItem,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { coasterCarEnvironmentRideArchetype } from "../internal/track-construction/coasterCarEnvironmentRideArchetype";
import { createTrackedRide } from "../internal/track-construction/createTrackedRide";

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
   * Place a track, its car and its waiting platforms as one module.
   *
   * The car stands at its rest distance, and the carrier anchors are its
   * contacts there. Each stop's anchor is the boarding threshold of a car held
   * at the stop. Motions carries the car along the same path.
   *
   * @param input Path, rigid car with a named threshold and rider contact, rest
   *   distance and named stops.
   * @returns A module that places the track, car and boarding platforms.
   *   Placement reports invalid geometry. A refused boarding stop leaves the
   *   car and the other platforms available.
   */
  export function trackedRide(
    input: IAutoMovieTrackedRide,
  ): IAutoMovieEnvironmentItem["use"] {
    return createTrackedRide(input);
  }
}
