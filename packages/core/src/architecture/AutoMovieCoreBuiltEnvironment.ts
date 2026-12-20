import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieSpaceObservationStation,
} from "@automovie/interface";

import { AutoMovieGeometryBuiltSpaceObservationOperations as SharedBuiltSpaceObservation } from "@automovie/geometry";
const prepareSpaceObservationStations = SharedBuiltSpaceObservation.prepareSpaceObservationStations;

/** Inspection station placement for the current renderer. */
export namespace AutoMovieCoreBuiltEnvironment {
  /**
   * Lay out a logical space's centre, corner and threshold observations.
   *
   * Station eyes clear the section boundary by 0.25 m and intersecting-height
   * obstacles by 0.3 m in plan. A corner or threshold can move at most 80%
   * toward the anchor. Unplaceable stations retain their ids and null poses.
   * A volume-less space returns no stations, and an unknown space throws.
   *
   * @param environment Building record holding the space.
   * @param spaceId Logical space to observe.
   * @param options The world boxes of the staged pieces the eyes must stay
   *   clear of; omitted, none.
   * @returns Eight interior stations plus one per opening on the space's
   *   boundaries, or none for a volume-less space.
   */
  export function spaceObservationStations(
    environment: IAutoMovieBuiltEnvironment,
    spaceId: string,
    options: IAutoMovieSpaceObservationStation.IOptions | undefined = undefined,
  ): IAutoMovieSpaceObservationStation[] {
    return prepareSpaceObservationStations(environment, spaceId, options);
  }
}
