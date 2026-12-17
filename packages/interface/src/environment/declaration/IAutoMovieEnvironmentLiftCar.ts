import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/** A lift's car with its own doors. */
export interface IAutoMovieEnvironmentLiftCar {
  /** The car in one model. */
  model: IAutoMovieEnvironmentModelSource;

  /**
   * Id of the model's `surface` site at the middle of its door sill, `+Y` up and
   * `+Z` out of the car.
   */
  sill: string;

  /** Ids of the joints that open its doors; none for a car without doors. */
  joints?: readonly string[];
}
