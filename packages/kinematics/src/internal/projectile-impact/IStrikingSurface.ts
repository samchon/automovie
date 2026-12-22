import type { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

/** The material point of a body that meets a ball. */
export interface IStrikingSurface {
  readonly bone: AutoMovieHumanoidBone;
  /** The point in the frame of its bone, metres. */
  readonly material: IAutoMovieVector3;
  /** The unit way from the point to the ball's centre, world frame. */
  readonly normal: IAutoMovieVector3;
  /** The distance from the point to the ball's centre, metres. */
  readonly distance: number;
}
