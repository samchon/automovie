import type {
  IAutoMovieProfilePoint,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The cut of a convex part by a plane. Its points have the plane's Z as their
 * first coordinate and its X as their second, so they run counterclockwise about
 * the plane's `+Y`.
 */
export interface IModelPartSection {
  /** The plane's frame in the model. */
  readonly frame: IAutoMovieRigidTransform;

  /** The cut's corners, counterclockwise. */
  readonly outline: readonly IAutoMovieProfilePoint[];

  /** A point of the model brought square into the plane. */
  readonly point: (point: IAutoMovieVector3) => IAutoMovieProfilePoint;

  /** A direction of the model brought square into the plane. */
  readonly direction: (direction: IAutoMovieVector3) => IAutoMovieProfilePoint;
}
