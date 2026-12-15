import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** A rectangular gate, such as a goal mouth. */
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
