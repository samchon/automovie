import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * A rectangular gate, such as a goal mouth.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanBallPlayRectangle {
  /** Gate discriminant. */
  kind: "rectangle";

  /** Centre, world metres. */
  centre: IAutoMovieVector3;

  /** Unit normal pointing to the credited side. */
  normal: IAutoMovieVector3;

  /** Unit direction in the gate plane along its height. */
  up: IAutoMovieVector3;

  /** Half width along up cross normal, metres. */
  halfWidth: number;

  /** Half height along up, metres. */
  halfHeight: number;
}
