import type { IAutoMovieVector3 } from "./IAutoMovieVector3";

/**
 * A plane in space with its own axes: a point and a right-handed orthonormal
 * basis.
 *
 * A point `(a, b)` of the plane lies at `origin + a·x + b·y`, and the plane
 * faces along `normal = x × y`.
 */
export interface IAutoMovieOrientedPlane {
  /** The plane's own zero point, metres. */
  origin: IAutoMovieVector3;

  /** Unit direction of the plane's first axis. */
  x: IAutoMovieVector3;

  /** Unit direction of the plane's second axis, perpendicular to the first. */
  y: IAutoMovieVector3;

  /** Unit direction the plane faces, the cross product of its axes. */
  normal: IAutoMovieVector3;
}
