import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** A round gate, such as a hoop's ring or a cup's mouth. */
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
