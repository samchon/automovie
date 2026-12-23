import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A frame that stands still.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationFixed {
  /** The discriminator. */
  kind: "fixed";

  /** Its origin, world metres. */
  at: IAutoMovieVector3;

  /** Its heading, degrees. */
  heading: number;
}
