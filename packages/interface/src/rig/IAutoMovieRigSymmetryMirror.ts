import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A mirror in a plane. */
export interface IAutoMovieRigSymmetryMirror {
  /** The variant. */
  readonly type: "mirror";

  /** A point of the plane, metres. */
  readonly point: IAutoMovieVector3;

  /** Unit normal of the plane. */
  readonly normal: IAutoMovieVector3;
}
