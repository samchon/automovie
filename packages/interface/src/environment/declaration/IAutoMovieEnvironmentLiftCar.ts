import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/**
 * A lift's car with its own doors.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentLiftCar {
  /** The car in one model. */
  model: IAutoMovieEnvironmentModelSource;

  /**
   * Id of the model's `aperture` site in its doorway. Its frame lies in the middle
   * of the car's sill, `+Y` up and `+Z` out of the car, and its width and height
   * are what a body passes with the doors open.
   */
  entrance: string;

  /** Ids of the joints that open its doors; none for a car without doors. */
  joints?: readonly string[];
}
