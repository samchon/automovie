import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentItem,
  IAutoMovieGeometryError,
  IAutoMovieModel,
  IAutoMovieResult,
  IAutoMovieTrackPath,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

import { coasterCarEnvironmentRideArchetype } from "../internal/track-construction/coasterCarEnvironmentRideArchetype";
import { createTrackedPath } from "../internal/track-construction/createTrackedPath";
import { createTrackedRide } from "../internal/track-construction/createTrackedRide";

/** Public operations for Auto Movie Environment Ride. */
export namespace AutoMovieArchetypeEnvironmentRide {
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
  ): IAutoMovieModel {
    return coasterCarEnvironmentRideArchetype(id);
  }

  /**
   * Prepare a reusable banked path through XYZ waypoints.
   *
   * @param input Local waypoints, closure and optional bank and lateral input.
   * @returns Approximate arc stations and their shared rigid frame sampler, or
   *   the geometry or bank finding that prevented preparation.
   */
  export function trackedPath(
    input: IAutoMovieTrackPath.IInput,
  ): IAutoMovieResult<
    IAutoMovieTrackPath.IPrepared,
    IAutoMovieArchetypeError | IAutoMovieGeometryError,
    null
  > {
    return createTrackedPath(input);
  }

  /**
   * Place a path, its car and its waiting platforms as one module.
   *
   * The car stands at its rest distance, and the carrier anchors are its
   * contacts there. Each stop's anchor is the boarding threshold of a car held
   * at the stop. Motions carries the car along the path.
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
