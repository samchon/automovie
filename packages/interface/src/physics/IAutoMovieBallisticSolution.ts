import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A solved launch velocity in world metres/second and strictly positive flight
 * time in seconds for the caller's constant acceleration and speed. Null
 * refusal belongs to launch solvers, not this successful result record.
 */
export interface IAutoMovieBallisticSolution {
  /**
   * Initial world velocity in metres/second; the requested speed constrains
   * its magnitude or its horizontal projection, as specified by the caller.
   */
  velocity: IAutoMovieVector3;

  /**
   * Strictly positive launch-relative seconds until the solved target contact.
   *
   * @exclusiveMinimum 0
   */
  time: number;
}
