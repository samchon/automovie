import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/**
 * One car on a track.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentRideCar {
  /** Id, unique among the ride's cars, and neither `track` nor `stops`. */
  id: string;

  /** The car, its origin on the path, `+Z` along it and `+Y` off the rails. */
  model: IAutoMovieEnvironmentModelSource;

  /**
   * Id of the model's level `surface` site over which a rider boards, off the
   * middle on one side. A car that serves a station has one.
   */
  boarding?: string;

  /**
   * Where it stands before any motion, metres along the path.
   *
   * @minimum 0
   */
  rest: number;
}
