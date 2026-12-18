import type { IAutoMovieMotionSpatialPath } from "../../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMovieEnvironmentRail } from "./IAutoMovieEnvironmentRail";
import type { IAutoMovieEnvironmentRideCar } from "./IAutoMovieEnvironmentRideCar";
import type { IAutoMovieEnvironmentStation } from "./IAutoMovieEnvironmentStation";

/**
 * Cars on a track, and the platforms where people board.
 *
 * Nothing here moves: a motion carries the cars along the published path and
 * stops them at the published distances. Anchors:
 *
 * - `<car>` and `<car>/<id>`: a car at rest, and its joints and sites.
 * - `stops/<station>`: the boarding threshold of the station's car held there.
 *
 * The rails are the part `track`, and a platform has its station's name.
 */
export interface IAutoMovieEnvironmentRide {
  /** Discriminator. */
  type: "ride";

  /**
   * The centre line at the rails' top in the ride's frame, its banking as `tilt`.
   */
  path: IAutoMovieMotionSpatialPath;

  /** The rails. */
  rail: IAutoMovieEnvironmentRail;

  /**
   * The cars, apart from each other at rest.
   *
   * @minItems 1
   */
  cars: readonly IAutoMovieEnvironmentRideCar[];

  /** The stations; none when absent. */
  stations?: readonly IAutoMovieEnvironmentStation[];
}
