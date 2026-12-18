import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/** The plate that calls the car, on the landing's side of the front wall. */
export interface IAutoMovieEnvironmentLiftCall {
  /** The plate, its back at the origin and its front along `+Z`. */
  model: IAutoMovieEnvironmentModelSource;

  /** Id of the joint or site a finger presses. */
  press: string;

  /**
   * Along `+X` from the doors' middle, metres.
   *
   * When absent, the plate's middle stands midway between the doors' frame and
   * the front wall's `+X` end. A lift with no shaft must state it. That place is
   * an estimate kept from earlier versions: no accessibility or lift standard
   * read so far places the plate along the wall, only its height.
   */
  x?: number;

  /** Height above the landing's floor, metres. */
  y: number;
}
