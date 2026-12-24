import type { IAutoMovieVector3 } from "@automovie/interface";

/** What stops at once when coordinates of a body are locked. */
export interface IStop {
  /** Number of the statement. */
  readonly statement: number;

  /** Number of the body. */
  readonly body: number;

  /** The second. */
  readonly second: number;

  /** Numbers of the coordinates whose rate jumps to 0. Nothing else explains that jump. */
  readonly coordinates: Int32Array;

  /** Centre of mass of the body, metres in the world. */
  readonly at: IAutoMovieVector3;

  /** What the body gains in momentum against its root, newton seconds in world axes. */
  readonly impulse: IAutoMovieVector3;

  /** What it gains in angular momentum about that centre, newton metre seconds in world axes. */
  readonly moment: IAutoMovieVector3;
}
