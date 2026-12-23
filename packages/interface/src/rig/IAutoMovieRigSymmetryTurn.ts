import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A turn about an axis. */
export interface IAutoMovieRigSymmetryTurn {
  /** The variant. */
  readonly type: "turn";

  /** A point of the axis, metres. */
  readonly point: IAutoMovieVector3;

  /** Unit direction of the axis. */
  readonly axis: IAutoMovieVector3;

  /** Degrees by the right-hand rule. */
  readonly angle: number;
}
