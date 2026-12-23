import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A round gate, such as a hoop's ring or a cup's mouth.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBallPlayDisc {
  /** Gate discriminant. */
  kind: "disc";

  /** Centre, world metres. */
  centre: IAutoMovieVector3;

  /** Unit normal pointing to the credited side. */
  normal: IAutoMovieVector3;

  /** Radius, metres. */
  radius: number;
}
