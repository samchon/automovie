import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModelDeclaration,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

import { declareEnvironmentRide } from "../internal/environment-declaration/declareEnvironmentRide";
import { coasterCarEnvironmentRideArchetype } from "../internal/ride-vehicles/coasterCarEnvironmentRideArchetype";

/** An amusement ride on a banked track: its car, rails and waiting platforms. */
export namespace AutoMovieArchetypeEnvironmentRide {
  /** The car is a declaration or a shared reference in the same module. */
  export interface ITrack extends Omit<IAutoMovieTrackedRide, "car"> {
    readonly car: IAutoMovieEnvironmentModelSource;
  }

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
   * @returns A model declaration with seat and boarding sites.
   */
  export function coasterCar(
    location: IAutoMovieCompilerLocation,
    id?: string,
  ): IAutoMovieModelDeclaration<CarAffordance> {
    return coasterCarEnvironmentRideArchetype(location, id);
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
   * @returns The ride declaration. The environment compiler reports invalid
   *   geometry.
   */
  export function trackedRide(
    input: ITrack,
  ): ReturnType<typeof declareEnvironmentRide> {
    return declareEnvironmentRide(input);
  }
}
