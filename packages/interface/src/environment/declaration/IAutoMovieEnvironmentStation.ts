import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * A level platform at the height of a car's threshold, on the threshold's side.
 *
 * The track must be level there. The platform keeps clear of the rails, of the
 * other platforms and of the box of every car anywhere on the path. A finding
 * gives a place where it does not and the depth of the overlap there.
 *
 * Stations that state the same platform at the same place share it, as the start
 * and the finish of a loop do. It is named after the first of them.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentStation {
  /** Id, unique among the ride's stations. */
  id: string;

  /** Id of the car that stops here. */
  car: string;

  /**
   * Where that car's origin stops, metres along the path.
   *
   * @minimum 0
   */
  at: number;

  /**
   * Size along the track about the threshold's middle, metres.
   *
   * The platform is never shorter than the car's boarding site, so a smaller
   * size is raised to that site's depth.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /**
   * Size away from the track, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Size down from its face, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Distance between the threshold and the platform, metres; 0 when absent.
   *
   * @minimum 0
   */
  gap?: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
