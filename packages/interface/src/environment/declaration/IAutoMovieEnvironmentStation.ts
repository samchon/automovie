import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * A level platform at the height of a car's threshold, on the threshold's side.
 *
 * The track must be level there. The platform keeps clear of the box of every car
 * that passes, and is refused with the depth of the overlap otherwise.
 */
export interface IAutoMovieEnvironmentStation {
  /** Id, unique among the ride's cars and stations. */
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
   * Distance between the threshold and the platform, metres; 0 when absent.
   *
   * @minimum 0
   */
  gap?: number;

  /** Its face. */
  finish: IAutoMovieEnvironmentFinish;
}
