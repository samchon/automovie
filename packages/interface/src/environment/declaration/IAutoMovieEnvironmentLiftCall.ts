import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/** The plate that calls the car, on the landing's side of the front wall. */
export interface IAutoMovieEnvironmentLiftCall {
  /** The plate, its back at the origin and its front along `+Z`. */
  model: IAutoMovieEnvironmentModelSource;

  /** Id of the joint or site a finger presses. */
  press: string;

  /** Along `+X` from the doors' middle, metres. */
  x: number;

  /** Height above the landing's floor, metres. */
  y: number;
}
